// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/// @title KYCRegistry
/// @notice On-chain investor onboarding for a regulated real-estate tokenization platform.
/// @dev Admins and KYC officers review submissions. Only approved wallets may buy or hold shares.
contract KYCRegistry is AccessControl {
    bytes32 public constant KYC_OFFICER_ROLE = keccak256("KYC_OFFICER_ROLE");

    enum Status {
        None,
        Pending,
        Approved,
        Rejected
    }

    struct Record {
        Status status;
        string fullName;
        string country;
        string documentHash;
        uint64 submittedAt;
        uint64 reviewedAt;
        address reviewer;
        string rejectionReason;
    }

    mapping(address => Record) private _records;
    address[] private _applicants;
    mapping(address => bool) private _seen;

    event KYCSubmitted(address indexed account, string fullName, string country, uint64 submittedAt);
    event KYCApproved(address indexed account, address indexed officer, uint64 reviewedAt);
    event KYCRejected(address indexed account, address indexed officer, string reason, uint64 reviewedAt);

    constructor(address admin) {
        require(admin != address(0), "KYC: zero admin");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(KYC_OFFICER_ROLE, admin);
    }

    /// @notice Investor submits identity details. Re-submission is allowed after rejection.
    function submitKYC(
        string calldata fullName,
        string calldata country,
        string calldata documentHash
    ) external {
        require(bytes(fullName).length > 0, "KYC: name required");
        require(bytes(country).length > 0, "KYC: country required");
        require(bytes(documentHash).length > 0, "KYC: document required");

        Record storage rec = _records[msg.sender];
        require(rec.status != Status.Approved, "KYC: already approved");
        require(rec.status != Status.Pending, "KYC: already pending");

        if (!_seen[msg.sender]) {
            _seen[msg.sender] = true;
            _applicants.push(msg.sender);
        }

        rec.status = Status.Pending;
        rec.fullName = fullName;
        rec.country = country;
        rec.documentHash = documentHash;
        rec.submittedAt = uint64(block.timestamp);
        rec.reviewedAt = 0;
        rec.reviewer = address(0);
        rec.rejectionReason = "";

        emit KYCSubmitted(msg.sender, fullName, country, rec.submittedAt);
    }

    function approveKYC(address account) external onlyRole(KYC_OFFICER_ROLE) {
        require(account != address(0), "KYC: zero address");
        Record storage rec = _records[account];
        require(rec.status == Status.Pending, "KYC: not pending");

        rec.status = Status.Approved;
        rec.reviewedAt = uint64(block.timestamp);
        rec.reviewer = msg.sender;
        rec.rejectionReason = "";

        emit KYCApproved(account, msg.sender, rec.reviewedAt);
    }

    function rejectKYC(address account, string calldata reason) external onlyRole(KYC_OFFICER_ROLE) {
        require(account != address(0), "KYC: zero address");
        require(bytes(reason).length > 0, "KYC: reason required");
        Record storage rec = _records[account];
        require(rec.status == Status.Pending, "KYC: not pending");

        rec.status = Status.Rejected;
        rec.reviewedAt = uint64(block.timestamp);
        rec.reviewer = msg.sender;
        rec.rejectionReason = reason;

        emit KYCRejected(account, msg.sender, reason, rec.reviewedAt);
    }

    /// @notice Admin override for sandbox / institutional wallets (e.g. the marketplace).
    function setApproved(address account, bool approved) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(account != address(0), "KYC: zero address");
        if (!_seen[account]) {
            _seen[account] = true;
            _applicants.push(account);
        }
        Record storage rec = _records[account];
        rec.status = approved ? Status.Approved : Status.Rejected;
        rec.reviewedAt = uint64(block.timestamp);
        rec.reviewer = msg.sender;
        if (rec.submittedAt == 0) rec.submittedAt = rec.reviewedAt;
    }

    function isApproved(address account) external view returns (bool) {
        return _records[account].status == Status.Approved;
    }

    function getRecord(address account) external view returns (Record memory) {
        return _records[account];
    }

    function getApplicants() external view returns (address[] memory) {
        return _applicants;
    }

    function applicantCount() external view returns (uint256) {
        return _applicants.length;
    }
}
