// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// @title RestaurantLoyalty
/// @notice A restaurant issues points and a customer redeems them.
contract RestaurantLoyalty {
    address public owner;
    mapping(address => uint256) private _points;
    uint256 public totalIssued;
    uint256 public totalRedeemed;

    event PointsEarned(address indexed customer, uint256 amount, uint256 balance);
    event PointsRedeemed(address indexed customer, uint256 amount, uint256 balance);

    error NotOwner();
    error ZeroAddress();
    error ZeroAmount();
    error InsufficientPoints(uint256 have, uint256 need);

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(address owner_) {
        if (owner_ == address(0)) revert ZeroAddress();
        owner = owner_;
    }

    function earn(address customer, uint256 amount) external onlyOwner {
        if (customer == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();
        _points[customer] += amount;
        totalIssued += amount;
        emit PointsEarned(customer, amount, _points[customer]);
    }

    function redeem(uint256 amount) external {
        if (amount == 0) revert ZeroAmount();
        uint256 have = _points[msg.sender];
        if (have < amount) revert InsufficientPoints(have, amount);
        _points[msg.sender] = have - amount;
        totalRedeemed += amount;
        emit PointsRedeemed(msg.sender, amount, _points[msg.sender]);
    }

    function balanceOf(address customer) external view returns (uint256) {
        return _points[customer];
    }
}
