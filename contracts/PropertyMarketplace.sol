// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {PropertyToken} from "./PropertyToken.sol";
import {IKYCRegistry} from "./interfaces/IKYCRegistry.sol";

/// @title PropertyMarketplace
/// @notice Lists tokenized properties and sells fractional ERC-20 shares against a payment token (e.g. USDC).
contract PropertyMarketplace is AccessControl, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant ASSET_MANAGER_ROLE = keccak256("ASSET_MANAGER_ROLE");

    struct Property {
        uint256 id;
        string name;
        string symbol;
        string location;
        string description;
        string imageURI;
        uint256 totalShares;
        uint256 soldShares;
        uint256 pricePerShare;
        address token;
        bool active;
        uint64 listedAt;
    }

    struct Sale {
        uint256 id;
        uint256 propertyId;
        address buyer;
        uint256 shares;
        uint256 amountPaid;
        uint64 timestamp;
    }

    IKYCRegistry public immutable kyc;
    IERC20 public immutable paymentToken;

    uint256 public propertyCount;
    uint256 public saleCount;
    uint256 public totalVolume;

    mapping(uint256 => Property) private _properties;
    mapping(uint256 => Sale) private _sales;
    mapping(uint256 => address[]) private _investors;
    mapping(uint256 => mapping(address => bool)) private _isInvestor;
    mapping(address => uint256[]) private _investorProperties;

    event PropertyListed(
        uint256 indexed propertyId,
        address indexed token,
        string name,
        uint256 totalShares,
        uint256 pricePerShare
    );
    event PropertyUpdated(uint256 indexed propertyId, uint256 pricePerShare, bool active);
    event SharesPurchased(
        uint256 indexed saleId,
        uint256 indexed propertyId,
        address indexed buyer,
        uint256 shares,
        uint256 amountPaid
    );
    event ProceedsWithdrawn(address indexed to, uint256 amount);

    constructor(address admin, address kyc_, address paymentToken_) {
        require(admin != address(0) && kyc_ != address(0) && paymentToken_ != address(0), "MKT: zero addr");
        kyc = IKYCRegistry(kyc_);
        paymentToken = IERC20(paymentToken_);
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ASSET_MANAGER_ROLE, admin);
    }

    function addProperty(
        string calldata name,
        string calldata symbol,
        string calldata location,
        string calldata description,
        string calldata imageURI,
        uint256 totalShares,
        uint256 pricePerShare
    ) external onlyRole(ASSET_MANAGER_ROLE) returns (uint256 id) {
        require(bytes(name).length > 0 && bytes(symbol).length > 0, "MKT: name/symbol");
        require(bytes(location).length > 0, "MKT: location");
        require(totalShares > 0 && totalShares <= 1_000_000_000, "MKT: shares");
        require(pricePerShare > 0, "MKT: price");

        id = ++propertyCount;

        PropertyToken token = new PropertyToken(
            name,
            symbol,
            address(kyc),
            address(this),
            address(this),
            id,
            imageURI,
            totalShares
        );

        _properties[id] = Property({
            id: id,
            name: name,
            symbol: symbol,
            location: location,
            description: description,
            imageURI: imageURI,
            totalShares: totalShares,
            soldShares: 0,
            pricePerShare: pricePerShare,
            token: address(token),
            active: true,
            listedAt: uint64(block.timestamp)
        });

        emit PropertyListed(id, address(token), name, totalShares, pricePerShare);
    }

    function updateProperty(
        uint256 propertyId,
        string calldata description,
        string calldata imageURI,
        uint256 pricePerShare,
        bool active
    ) external onlyRole(ASSET_MANAGER_ROLE) {
        Property storage p = _requireProperty(propertyId);
        require(pricePerShare > 0, "MKT: price");
        p.description = description;
        p.imageURI = imageURI;
        p.pricePerShare = pricePerShare;
        p.active = active;
        emit PropertyUpdated(propertyId, pricePerShare, active);
    }

    function setPropertyActive(uint256 propertyId, bool active) external onlyRole(ASSET_MANAGER_ROLE) {
        Property storage p = _requireProperty(propertyId);
        p.active = active;
        emit PropertyUpdated(propertyId, p.pricePerShare, active);
    }

    function pauseToken(uint256 propertyId) external onlyRole(ASSET_MANAGER_ROLE) {
        PropertyToken(_requireProperty(propertyId).token).pause();
    }

    function unpauseToken(uint256 propertyId) external onlyRole(ASSET_MANAGER_ROLE) {
        PropertyToken(_requireProperty(propertyId).token).unpause();
    }

    /// @notice Purchase whole shares of a listed property. Buyer must be KYC-approved.
    function buyShares(uint256 propertyId, uint256 shares) external nonReentrant whenNotPaused {
        require(kyc.isApproved(msg.sender), "MKT: KYC required");
        require(shares > 0, "MKT: zero shares");

        Property storage p = _requireProperty(propertyId);
        require(p.active, "MKT: not on sale");
        require(p.soldShares + shares <= p.totalShares, "MKT: sold out");

        uint256 cost = shares * p.pricePerShare;
        p.soldShares += shares;

        paymentToken.safeTransferFrom(msg.sender, address(this), cost);
        IERC20(p.token).safeTransfer(msg.sender, shares * 1e18);

        if (!_isInvestor[propertyId][msg.sender]) {
            _isInvestor[propertyId][msg.sender] = true;
            _investors[propertyId].push(msg.sender);
            _investorProperties[msg.sender].push(propertyId);
        }

        uint256 saleId = ++saleCount;
        _sales[saleId] = Sale({
            id: saleId,
            propertyId: propertyId,
            buyer: msg.sender,
            shares: shares,
            amountPaid: cost,
            timestamp: uint64(block.timestamp)
        });
        totalVolume += cost;

        emit SharesPurchased(saleId, propertyId, msg.sender, shares, cost);
    }

    function withdrawProceeds(address to, uint256 amount) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(to != address(0), "MKT: zero addr");
        uint256 bal = paymentToken.balanceOf(address(this));
        uint256 sendAmount = amount == 0 ? bal : amount;
        require(sendAmount > 0 && sendAmount <= bal, "MKT: amount");
        paymentToken.safeTransfer(to, sendAmount);
        emit ProceedsWithdrawn(to, sendAmount);
    }

    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    function getProperty(uint256 propertyId) external view returns (Property memory) {
        return _requireProperty(propertyId);
    }

    function getProperties() external view returns (Property[] memory list) {
        list = new Property[](propertyCount);
        for (uint256 i = 1; i <= propertyCount; i++) {
            list[i - 1] = _properties[i];
        }
    }

    function getSale(uint256 saleId) external view returns (Sale memory) {
        require(saleId > 0 && saleId <= saleCount, "MKT: sale");
        return _sales[saleId];
    }

    function getSales(uint256 offset, uint256 limit) external view returns (Sale[] memory list) {
        if (offset >= saleCount || limit == 0) return new Sale[](0);
        uint256 end = offset + limit;
        if (end > saleCount) end = saleCount;
        uint256 n = end - offset;
        list = new Sale[](n);
        for (uint256 i = 0; i < n; i++) {
            list[i] = _sales[saleCount - offset - i];
        }
    }

    function getInvestors(uint256 propertyId) external view returns (address[] memory) {
        _requireProperty(propertyId);
        return _investors[propertyId];
    }

    function getInvestorProperties(address account) external view returns (uint256[] memory) {
        return _investorProperties[account];
    }

    function availableShares(uint256 propertyId) external view returns (uint256) {
        Property storage p = _requireProperty(propertyId);
        return p.totalShares - p.soldShares;
    }

    function _requireProperty(uint256 propertyId) internal view returns (Property storage p) {
        require(propertyId > 0 && propertyId <= propertyCount, "MKT: property");
        p = _properties[propertyId];
    }
}
