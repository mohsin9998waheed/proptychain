// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title MockUSDC
/// @notice 6-decimal dollar token for local and testnet demos. Includes a public faucet.
contract MockUSDC is ERC20, Ownable {
    constructor(address owner_) ERC20("USD Coin (Demo)", "USDC") Ownable(owner_) {
        _mint(owner_, 10_000_000 * 1e6);
    }

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function faucet(uint256 amount) external {
        require(amount > 0 && amount <= 1_000_000 * 1e6, "USDC: faucet cap");
        _mint(msg.sender, amount);
    }

    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}
