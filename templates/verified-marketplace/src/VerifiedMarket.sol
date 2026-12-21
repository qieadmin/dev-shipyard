// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// @notice The part of QIE ID this market reads. QIE ID is an ERC-721 of
///         .qie names; holding at least one is the badge that gates a trade.
interface IQieId {
    function balanceOf(address owner) external view returns (uint256);
}

/// @title VerifiedMarket
/// @notice Lists and purchases require a QIE ID. Payment is held until the buyer releases it.
contract VerifiedMarket {
    uint8 internal constant LISTED = 1;
    uint8 internal constant PAID = 2;
    uint8 internal constant RELEASED = 3;
    uint8 internal constant REFUNDED = 4;

    struct Listing {
        address seller;
        address buyer;
        uint96 price;
        bytes32 item;
        uint8 state;
    }

    IQieId public immutable qieId;
    uint256 public nextId;
    mapping(uint256 => Listing) public listings;

    event Listed(uint256 indexed id, address indexed seller, bytes32 item, uint256 price);
    event Bought(uint256 indexed id, address indexed buyer);
    event Released(uint256 indexed id);
    event Refunded(uint256 indexed id);

    error NeedsQieId();
    error BadListing();
    error UnknownListing();
    error WrongState();
    error NotBuyer();
    error NotSeller();
    error WrongPayment(uint256 sent, uint256 price);
    error TransferFailed();

    constructor(IQieId qieId_) {
        if (address(qieId_) == address(0)) revert NeedsQieId();
        qieId = qieId_;
    }

    function _gated() internal view {
        if (qieId.balanceOf(msg.sender) == 0) revert NeedsQieId();
    }

    function list(bytes32 item, uint96 price) external returns (uint256 id) {
        _gated();
        if (item == bytes32(0) || price == 0) revert BadListing();
        id = ++nextId;
        listings[id] = Listing({seller: msg.sender, buyer: address(0), price: price, item: item, state: LISTED});
        emit Listed(id, msg.sender, item, price);
    }

    function buy(uint256 id) external payable {
        _gated();
        Listing storage listing = listings[id];
        if (listing.state == 0) revert UnknownListing();
        if (listing.state != LISTED) revert WrongState();
        if (msg.value != listing.price) revert WrongPayment(msg.value, listing.price);
        listing.buyer = msg.sender;
        listing.state = PAID;
        emit Bought(id, msg.sender);
    }

    function release(uint256 id) external {
        Listing storage listing = listings[id];
        if (listing.state != PAID) revert WrongState();
        if (msg.sender != listing.buyer) revert NotBuyer();
        listing.state = RELEASED;
        (bool ok,) = listing.seller.call{value: listing.price}("");
        if (!ok) revert TransferFailed();
        emit Released(id);
    }

    function refund(uint256 id) external {
        Listing storage listing = listings[id];
        if (listing.state != PAID) revert WrongState();
        if (msg.sender != listing.seller) revert NotSeller();
        listing.state = REFUNDED;
        (bool ok,) = listing.buyer.call{value: listing.price}("");
        if (!ok) revert TransferFailed();
        emit Refunded(id);
    }
}
