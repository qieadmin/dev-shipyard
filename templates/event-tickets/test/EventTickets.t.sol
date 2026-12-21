// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {EventTickets} from "../src/EventTickets.sol";

contract EventTicketsTest is Test {
    EventTickets internal tickets;
    address internal organiser = makeAddr("organiser");
    address internal guest = makeAddr("guest");

    function setUp() public {
        tickets = new EventTickets();
    }

    function test_buy_and_check_in_once() public {
        vm.prank(organiser);
        uint256 gatheringId = tickets.create(bytes32("sample"), 2, 1 ether);
        vm.deal(guest, 1 ether);
        vm.prank(guest);
        uint256 ticketId = tickets.buy{value: 1 ether}(gatheringId);
        assertEq(organiser.balance, 1 ether);
        (, address holder, bool checkedIn) = tickets.tickets(ticketId);
        assertEq(holder, guest);
        assertFalse(checkedIn);

        vm.prank(organiser);
        tickets.checkIn(ticketId);
        (,, checkedIn) = tickets.tickets(ticketId);
        assertTrue(checkedIn);

        vm.prank(organiser);
        vm.expectRevert(EventTickets.AlreadyCheckedIn.selector);
        tickets.checkIn(ticketId);
    }

    function test_wrong_payment_and_sold_out() public {
        vm.prank(organiser);
        uint256 gatheringId = tickets.create(bytes32("sample"), 1, 2 ether);
        vm.deal(guest, 2 ether);
        vm.prank(guest);
        vm.expectRevert(abi.encodeWithSelector(EventTickets.WrongPayment.selector, 1 ether, 2 ether));
        tickets.buy{value: 1 ether}(gatheringId);

        vm.prank(guest);
        tickets.buy{value: 2 ether}(gatheringId);
        vm.deal(guest, 2 ether);
        vm.prank(guest);
        vm.expectRevert(EventTickets.SoldOut.selector);
        tickets.buy{value: 2 ether}(gatheringId);
    }

    function test_empty_label_is_refused() public {
        vm.expectRevert(EventTickets.EmptyLabel.selector);
        tickets.create(bytes32(0), 1, 0);
    }

    function test_only_the_organiser_checks_in() public {
        vm.prank(organiser);
        uint256 gatheringId = tickets.create(bytes32("sample"), 1, 0);
        uint256 ticketId = tickets.buy(gatheringId);
        vm.prank(guest);
        vm.expectRevert(EventTickets.NotOrganiser.selector);
        tickets.checkIn(ticketId);
    }
}
