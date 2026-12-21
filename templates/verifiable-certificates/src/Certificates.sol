// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// @title Certificates
/// @notice An issuer records a certificate. Anyone can verify it, and the issuer can revoke it.
contract Certificates {
    struct Certificate {
        address recipient;
        bytes32 titleHash;
        uint64 issuedAt;
        bool revoked;
    }

    address public issuer;
    uint256 public nextId;
    mapping(uint256 => Certificate) private _certs;

    event Issued(uint256 indexed id, address indexed recipient, bytes32 titleHash);
    event Revoked(uint256 indexed id);

    error NotIssuer();
    error ZeroAddress();
    error EmptyTitle();
    error UnknownCertificate();
    error AlreadyRevoked();

    modifier onlyIssuer() {
        if (msg.sender != issuer) revert NotIssuer();
        _;
    }

    constructor(address issuer_) {
        if (issuer_ == address(0)) revert ZeroAddress();
        issuer = issuer_;
    }

    function issue(address recipient, bytes32 titleHash) external onlyIssuer returns (uint256 id) {
        if (recipient == address(0)) revert ZeroAddress();
        if (titleHash == bytes32(0)) revert EmptyTitle();
        id = ++nextId;
        _certs[id] = Certificate({
            recipient: recipient,
            titleHash: titleHash,
            issuedAt: uint64(block.timestamp),
            revoked: false
        });
        emit Issued(id, recipient, titleHash);
    }

    function revoke(uint256 id) external onlyIssuer {
        Certificate storage cert = _certs[id];
        if (cert.recipient == address(0)) revert UnknownCertificate();
        if (cert.revoked) revert AlreadyRevoked();
        cert.revoked = true;
        emit Revoked(id);
    }

    function verify(uint256 id)
        external
        view
        returns (address recipient, bytes32 titleHash, address issuer_, bool valid, uint64 issuedAt)
    {
        Certificate storage cert = _certs[id];
        if (cert.recipient == address(0)) revert UnknownCertificate();
        return (cert.recipient, cert.titleHash, issuer, !cert.revoked, cert.issuedAt);
    }
}
