// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// @title EventTickets
/// @notice Tickets for a gathering the organiser names. The contract stores
///         no venue and no calendar date.
contract EventTickets {
    struct Gathering {
        address organiser;
        bytes32 label;
        uint32 supply;
        uint32 sold;
        uint96 price;
        bool open;
    }

    struct Ticket {
        uint256 gatheringId;
        address holder;
        bool checkedIn;
    }

    uint256 public nextGathering;
    uint256 public nextTicket;
    mapping(uint256 => Gathering) public gatherings;
    mapping(uint256 => Ticket) public tickets;

    event GatheringCreated(uint256 indexed id, address indexed organiser, bytes32 label);
    event TicketBought(uint256 indexed ticketId, uint256 indexed gatheringId, address indexed holder);
    event TicketCheckedIn(uint256 indexed ticketId);

    error NotOrganiser();
    error EmptyLabel();
    error BadSupply();
    error Closed();
    error SoldOut();
    error WrongPayment(uint256 sent, uint256 price);
    error UnknownTicket();
    error AlreadyCheckedIn();
    error PaymentFailed();

    function create(bytes32 label, uint32 supply, uint96 price) external returns (uint256 id) {
        if (label == bytes32(0)) revert EmptyLabel();
        if (supply == 0) revert BadSupply();
        id = ++nextGathering;
        gatherings[id] = Gathering({
            organiser: msg.sender,
            label: label,
            supply: supply,
            sold: 0,
            price: price,
            open: true
        });
        emit GatheringCreated(id, msg.sender, label);
    }

    function buy(uint256 gatheringId) external payable returns (uint256 ticketId) {
        Gathering storage gathering = gatherings[gatheringId];
        if (gathering.organiser == address(0) || !gathering.open) revert Closed();
        if (gathering.sold >= gathering.supply) revert SoldOut();
        if (msg.value != gathering.price) revert WrongPayment(msg.value, gathering.price);
        gathering.sold += 1;
        ticketId = ++nextTicket;
        tickets[ticketId] = Ticket({gatheringId: gatheringId, holder: msg.sender, checkedIn: false});
        emit TicketBought(ticketId, gatheringId, msg.sender);
        if (gathering.price > 0) {
            (bool ok,) = gathering.organiser.call{value: gathering.price}("");
            if (!ok) revert PaymentFailed();
        }
    }

    function checkIn(uint256 ticketId) external {
        Ticket storage ticket = tickets[ticketId];
        if (ticket.holder == address(0)) revert UnknownTicket();
        if (msg.sender != gatherings[ticket.gatheringId].organiser) revert NotOrganiser();
        if (ticket.checkedIn) revert AlreadyCheckedIn();
        ticket.checkedIn = true;
        emit TicketCheckedIn(ticketId);
    }
}
