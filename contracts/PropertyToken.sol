// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Pausable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Pausable.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IKYCRegistry} from "./interfaces/IKYCRegistry.sol";

/// @title PropertyToken
/// @notice ERC-20 share token for a single real-estate asset. Transfers are gated by KYC.
/// @dev 1 whole token (1e18) equals 1 ownership share of the underlying property.
contract PropertyToken is ERC20, ERC20Pausable, Ownable {
    IKYCRegistry public immutable kyc;
    address public immutable marketplace;
    uint256 public immutable propertyId;
    string public propertyURI;

    error KYCRequired(address account);

    constructor(
        string memory name_,
        string memory symbol_,
        address kyc_,
        address marketplace_,
        address owner_,
        uint256 propertyId_,
        string memory propertyURI_,
        uint256 initialShares
    ) ERC20(name_, symbol_) Ownable(owner_) {
        require(kyc_ != address(0) && marketplace_ != address(0) && owner_ != address(0), "PT: zero addr");
        require(initialShares > 0, "PT: zero supply");

        kyc = IKYCRegistry(kyc_);
        marketplace = marketplace_;
        propertyId = propertyId_;
        propertyURI = propertyURI_;

        _mint(marketplace_, initialShares * 1e18);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    function setPropertyURI(string calldata uri) external onlyOwner {
        propertyURI = uri;
    }

    function _isTransferAllowed(address account) internal view returns (bool) {
        if (account == address(0) || account == marketplace || account == owner()) return true;
        return kyc.isApproved(account);
    }

    function _update(address from, address to, uint256 value) internal override(ERC20, ERC20Pausable) {
        if (from != address(0) && !_isTransferAllowed(from)) revert KYCRequired(from);
        if (to != address(0) && !_isTransferAllowed(to)) revert KYCRequired(to);
        super._update(from, to, value);
    }
}
