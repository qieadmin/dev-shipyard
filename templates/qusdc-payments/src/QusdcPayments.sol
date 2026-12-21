// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address owner) external view returns (uint256);
}

/// @title QusdcPayments
/// @notice A merchant requests a payment. It can be paid once.
///         QUSDC on QIE uses 6 decimals. A fee-on-transfer token is refused.
contract QusdcPayments {
    struct Request {
        address merchant;
        uint96 amount;
        address payer;
        bool paid;
    }

    IERC20 public immutable token;
    mapping(bytes32 => Request) public requests;

    event PaymentRequested(bytes32 indexed id, address indexed merchant, uint256 amount);
    event PaymentMade(bytes32 indexed id, address indexed payer, uint256 amount);

    error ZeroAddress();
    error ZeroAmount();
    error AmountTooLarge();
    error UnknownRequest();
    error AlreadyExists();
    error AlreadyPaid();
    error FeeOnTransferToken();
    error TokenCallFailed();

    constructor(IERC20 token_) {
        if (address(token_) == address(0)) revert ZeroAddress();
        token = token_;
    }

    function requestPayment(bytes32 id, uint256 amount) external {
        if (id == bytes32(0)) revert UnknownRequest();
        if (amount == 0) revert ZeroAmount();
        if (amount > type(uint96).max) revert AmountTooLarge();
        if (requests[id].merchant != address(0)) revert AlreadyExists();
        requests[id] = Request({merchant: msg.sender, amount: uint96(amount), payer: address(0), paid: false});
        emit PaymentRequested(id, msg.sender, amount);
    }

    function pay(bytes32 id) external {
        Request storage request = requests[id];
        if (request.merchant == address(0)) revert UnknownRequest();
        if (request.paid) revert AlreadyPaid();
        request.paid = true;
        request.payer = msg.sender;
        uint256 beforeBal = token.balanceOf(request.merchant);
        _call(abi.encodeCall(IERC20.transferFrom, (msg.sender, request.merchant, request.amount)));
        if (token.balanceOf(request.merchant) - beforeBal != request.amount) revert FeeOnTransferToken();
        emit PaymentMade(id, msg.sender, request.amount);
    }

    function _call(bytes memory data) private {
        if (address(token).code.length == 0) revert TokenCallFailed();
        (bool ok, bytes memory ret) = address(token).call(data);
        if (!ok || (ret.length != 0 && !abi.decode(ret, (bool)))) revert TokenCallFailed();
    }
}
