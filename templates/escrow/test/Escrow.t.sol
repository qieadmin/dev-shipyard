// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {Escrow} from "../src/Escrow.sol";

contract EscrowTest is Test {
    Escrow internal escrow;
    address internal buyer = makeAddr("buyer");
    address internal seller = makeAddr("seller");

    function setUp() public {
        escrow = new Escrow();
        vm.deal(buyer, 5 ether);
    }

    function test_both_confirmations_pay_the_seller() public {
        vm.prank(buyer);
        uint256 id = escrow.open{value: 1 ether}(seller);
        assertEq(address(escrow).balance, 1 ether);

        vm.prank(buyer);
        escrow.confirm(id);
        assertEq(seller.balance, 0);

        vm.prank(seller);
        escrow.confirm(id);
        assertEq(seller.balance, 1 ether);
        assertEq(address(escrow).balance, 0);
    }

    function test_buyer_can_refund_before_the_seller_confirms() public {
        vm.prank(buyer);
        uint256 id = escrow.open{value: 2 ether}(seller);
        vm.prank(buyer);
        escrow.refund(id);
        assertEq(buyer.balance, 5 ether);
    }

    function test_refund_stops_after_the_seller_confirms() public {
        vm.prank(buyer);
        uint256 id = escrow.open{value: 1 ether}(seller);
        vm.prank(seller);
        escrow.confirm(id);
        vm.prank(buyer);
        vm.expectRevert(Escrow.SellerAlreadyConfirmed.selector);
        escrow.refund(id);
    }

    function test_a_stranger_cannot_confirm() public {
        vm.prank(buyer);
        uint256 id = escrow.open{value: 1 ether}(seller);
        vm.prank(makeAddr("stranger"));
        vm.expectRevert(Escrow.NotParty.selector);
        escrow.confirm(id);
    }
}
