const fs = require("fs");
const path = require("path");
const { ethers } = require("hardhat");

const usdc = (n) => ethers.parseUnits(String(n), 6);

const SEED_PROPERTIES = [
  {
    name: "Aether Residences",
    symbol: "AETHER",
    location: "Dubai Marina, United Arab Emirates",
    description:
      "A 62-storey waterfront tower with hotel-grade amenities, private marina berths, and unobstructed Gulf views. Tokenised as 12,000 equal shares.",
    imageURI:
      "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1600&q=80",
    totalShares: 12_000,
    pricePerShare: usdc(275),
  },
  {
    name: "Kensington Square",
    symbol: "KENSQ",
    location: "Kensington, London, United Kingdom",
    description:
      "A restored Georgian terrace arranged as six lateral apartments around a private garden square. Income is distributed from long-let residential leases.",
    imageURI:
      "https://images.unsplash.com/photo-1486299267070-83823f5448dd?auto=format&fit=crop&w=1600&q=80",
    totalShares: 8_000,
    pricePerShare: usdc(420),
  },
  {
    name: "Park Avenue Atelier",
    symbol: "PARKAV",
    location: "Upper East Side, New York, USA",
    description:
      "A full-floor pre-war penthouse reconstituted as a fractional ownership vehicle. Building reserves and a 10-year capex plan sit off-chain with the SPV trustee.",
    imageURI:
      "https://images.unsplash.com/photo-1486325212027-8081e485255e?auto=format&fit=crop&w=1600&q=80",
    totalShares: 5_000,
    pricePerShare: usdc(950),
  },
  {
    name: "Marina Bay Suites",
    symbol: "BAY",
    location: "Marina Bay, Singapore",
    description:
      "Serviced residences overlooking the bay, leased to a five-star operator on a 15-year management contract with an indexed base rent.",
    imageURI:
      "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1600&q=80",
    totalShares: 15_000,
    pricePerShare: usdc(180),
  },
  {
    name: "Alpine Lodge One",
    symbol: "ALPS",
    location: "Zermatt, Switzerland",
    description:
      "A chalet-hotel with 18 keys, ski-in access, and a strong winter occupancy track record. Shares represent beneficial interest in the Swiss SPV.",
    imageURI:
      "https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=1600&q=80",
    totalShares: 6_000,
    pricePerShare: usdc(610),
  },
];

async function main() {
  const [deployer, officer, investor] = await ethers.getSigners();
  console.log("Deployer:", deployer.address);

  const MockUSDC = await ethers.getContractFactory("MockUSDC");
  const payment = await MockUSDC.deploy(deployer.address);
  await payment.waitForDeployment();

  const KYCRegistry = await ethers.getContractFactory("KYCRegistry");
  const kyc = await KYCRegistry.deploy(deployer.address);
  await kyc.waitForDeployment();

  const officerRole = await kyc.KYC_OFFICER_ROLE();
  if (officer) {
    await (await kyc.grantRole(officerRole, officer.address)).wait();
  }

  const PropertyMarketplace = await ethers.getContractFactory("PropertyMarketplace");
  const market = await PropertyMarketplace.deploy(
    deployer.address,
    await kyc.getAddress(),
    await payment.getAddress()
  );
  await market.waitForDeployment();

  await (await kyc.setApproved(await market.getAddress(), true)).wait();
  await (await kyc.setApproved(deployer.address, true)).wait();

  for (const item of SEED_PROPERTIES) {
    const tx = await market.addProperty(
      item.name,
      item.symbol,
      item.location,
      item.description,
      item.imageURI,
      item.totalShares,
      item.pricePerShare
    );
    await tx.wait();
    console.log("Listed:", item.name);
  }

  if (investor) {
    await (await payment.mint(investor.address, usdc(2_000_000))).wait();
    console.log("Seeded demo investor:", investor.address);
  }

  const payload = {
    chainId: Number((await ethers.provider.getNetwork()).chainId),
    deployer: deployer.address,
    officer: officer ? officer.address : deployer.address,
    investor: investor ? investor.address : "",
    contracts: {
      MockUSDC: await payment.getAddress(),
      KYCRegistry: await kyc.getAddress(),
      PropertyMarketplace: await market.getAddress(),
    },
  };

  const outDir = path.join(__dirname, "..", "frontend", "src", "config");
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, "deployed.json");
  fs.writeFileSync(outFile, JSON.stringify(payload, null, 2));
  console.log("Wrote", outFile);
  console.log(JSON.stringify(payload, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
