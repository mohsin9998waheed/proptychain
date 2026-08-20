const { expect } = require("chai");
const { ethers } = require("hardhat");

const usdc = (n) => ethers.parseUnits(String(n), 6);

describe("ProptyChain", function () {
  let admin, officer, investor, outsider;
  let payment, kyc, market;

  beforeEach(async function () {
    [admin, officer, investor, outsider] = await ethers.getSigners();

    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    payment = await MockUSDC.deploy(admin.address);

    const KYCRegistry = await ethers.getContractFactory("KYCRegistry");
    kyc = await KYCRegistry.deploy(admin.address);
    await kyc.grantRole(await kyc.KYC_OFFICER_ROLE(), officer.address);

    const PropertyMarketplace = await ethers.getContractFactory("PropertyMarketplace");
    market = await PropertyMarketplace.deploy(admin.address, await kyc.getAddress(), await payment.getAddress());

    await payment.mint(investor.address, usdc(1_000_000));
    await payment.connect(investor).approve(await market.getAddress(), ethers.MaxUint256);
  });

  async function listProperty() {
    const tx = await market.addProperty(
      "Marina Residences",
      "MARINA",
      "Dubai Marina, UAE",
      "Waterfront tower with hotel-grade amenities.",
      "ipfs://property/1",
      10_000,
      usdc(250)
    );
    await tx.wait();
    return market.getProperty(1);
  }

  async function approveInvestor() {
    await kyc.connect(investor).submitKYC("Ada Lovelace", "AE", "ipfs://kyc/ada");
    await kyc.connect(officer).approveKYC(investor.address);
  }

  it("lists a property and mints the full share supply to the marketplace", async function () {
    const property = await listProperty();
    expect(property.name).to.equal("Marina Residences");
    expect(property.totalShares).to.equal(10_000n);
    expect(property.active).to.equal(true);

    const token = await ethers.getContractAt("PropertyToken", property.token);
    expect(await token.balanceOf(await market.getAddress())).to.equal(ethers.parseEther("10000"));
  });

  it("rejects share purchases without KYC", async function () {
    await listProperty();
    await expect(market.connect(investor).buyShares(1, 10)).to.be.revertedWith("MKT: KYC required");
  });

  it("sells shares to a KYC-approved investor and records the sale", async function () {
    await listProperty();
    await approveInvestor();

    await expect(market.connect(investor).buyShares(1, 40))
      .to.emit(market, "SharesPurchased")
      .withArgs(1, 1, investor.address, 40, usdc(10_000));

    const property = await market.getProperty(1);
    expect(property.soldShares).to.equal(40n);
    expect(await market.totalVolume()).to.equal(usdc(10_000));

    const token = await ethers.getContractAt("PropertyToken", property.token);
    expect(await token.balanceOf(investor.address)).to.equal(ethers.parseEther("40"));

    const sales = await market.getSales(0, 10);
    expect(sales.length).to.equal(1);
    expect(sales[0].buyer).to.equal(investor.address);
  });

  it("cannot oversell a property", async function () {
    await market.addProperty("Tiny Loft", "LOFT", "Soho", "Studio", "ipfs://x", 5, usdc(100));
    await approveInvestor();
    await market.connect(investor).buyShares(1, 5);
    await expect(market.connect(investor).buyShares(1, 1)).to.be.revertedWith("MKT: sold out");
  });

  it("blocks token transfers to wallets that are not KYC-approved", async function () {
    await listProperty();
    await approveInvestor();
    await market.connect(investor).buyShares(1, 10);

    const property = await market.getProperty(1);
    const token = await ethers.getContractAt("PropertyToken", property.token);

    await expect(token.connect(investor).transfer(outsider.address, ethers.parseEther("1"))).to.be.revertedWithCustomError(
      token,
      "KYCRequired"
    );
  });

  it("lets a KYC officer reject and the investor resubmit", async function () {
    await kyc.connect(investor).submitKYC("Ada", "GB", "ipfs://doc");
    await kyc.connect(officer).rejectKYC(investor.address, "Document expired");
    const rejected = await kyc.getRecord(investor.address);
    expect(rejected.status).to.equal(3);

    await kyc.connect(investor).submitKYC("Ada Lovelace", "GB", "ipfs://doc2");
    await kyc.connect(officer).approveKYC(investor.address);
    expect(await kyc.isApproved(investor.address)).to.equal(true);
  });

  it("allows the admin to withdraw sale proceeds", async function () {
    await listProperty();
    await approveInvestor();
    await market.connect(investor).buyShares(1, 4);

    const before = await payment.balanceOf(admin.address);
    await market.withdrawProceeds(admin.address, 0);
    const after = await payment.balanceOf(admin.address);
    expect(after - before).to.equal(usdc(1_000));
  });

  it("pauses the marketplace", async function () {
    await listProperty();
    await approveInvestor();
    await market.pause();
    await expect(market.connect(investor).buyShares(1, 1)).to.be.revertedWithCustomError(market, "EnforcedPause");
  });
});
