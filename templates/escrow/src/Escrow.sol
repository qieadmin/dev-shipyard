// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// @title Escrow
/// @notice The buyer locks a payment. Both sides confirm before the seller is paid.
contract Escrow {
    enum State { None, Funded, Released, Refunded }

    struct Deal {
        address buyer;
        address seller;
        uint96 amount;
        State state;
        bool buyerOk;
        bool sellerOk;
    }

    uint256 public nextId;
    mapping(uint256 => Deal) public deals;

    event DealOpened(uint256 indexed id, address indexed buyer, address indexed seller, uint256 amount);
    event Confirmed(uint256 indexed id, address indexed party);
    event Released(uint256 indexed id);
    event Refunded(uint256 indexed id);

    error ZeroAddress();
    error ZeroAmount();
    error WrongState();
    error NotParty();
    error SellerAlreadyConfirmed();
    error TransferFailed();

    function open(address seller) external payable returns (uint256 id) {
        if (seller == address(0) || seller == msg.sender) revert ZeroAddress();
        if (msg.value == 0 || msg.value > type(uint96).max) revert ZeroAmount();
        id = ++nextId;
        deals[id] = Deal({
            buyer: msg.sender,
            seller: seller,
            amount: uint96(msg.value),
            state: State.Funded,
            buyerOk: false,
            sellerOk: false
        });
        emit DealOpened(id, msg.sender, seller, msg.value);
    }

    function confirm(uint256 id) external {
        Deal storage deal = deals[id];
        if (deal.state != State.Funded) revert WrongState();
        if (msg.sender == deal.buyer) deal.buyerOk = true;
        else if (msg.sender == deal.seller) deal.sellerOk = true;
        else revert NotParty();
        emit Confirmed(id, msg.sender);
        if (deal.buyerOk && deal.sellerOk) {
            deal.state = State.Released;
            (bool ok,) = deal.seller.call{value: deal.amount}("");
            if (!ok) revert TransferFailed();
            emit Released(id);
        }
    }

    function refund(uint256 id) external {
        Deal storage deal = deals[id];
        if (deal.state != State.Funded) revert WrongState();
        if (msg.sender != deal.buyer) revert NotParty();
        if (deal.sellerOk) revert SellerAlreadyConfirmed();
        deal.state = State.Refunded;
        (bool ok,) = deal.buyer.call{value: deal.amount}("");
        if (!ok) revert TransferFailed();
        emit Refunded(id);
    }
}
