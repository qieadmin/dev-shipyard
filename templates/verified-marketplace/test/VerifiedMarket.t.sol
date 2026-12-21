// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {IQieId, VerifiedMarket} from "../src/VerifiedMarket.sol";

contract MockQieId {
    mapping(address => uint256) public balanceOf;

    function set(address owner, uint256 amount) external {
        balanceOf[owner] = amount;
    }
}

contract VerifiedMarketTest is Test {
    MockQieId internal ids;
    VerifiedMarket internal market;
    address internal seller = makeAddr("seller");
    address internal buyer = makeAddr("buyer");
    address internal stranger = makeAddr("stranger");

    function setUp() public {
        ids = new MockQieId();
        market = new VerifiedMarket(IQieId(address(ids)));
        ids.set(seller, 1);
        ids.set(buyer, 1);
    }

    function test_qie_id_gates_a_listing() public {
        vm.prank(stranger);
        vm.expectRevert(VerifiedMarket.NeedsQieId.selector);
        market.list(bytes32("desk"), 1 ether);
    }

    function test_payment_is_held_until_release() public {
        vm.prank(seller);
        uint256 id = market.list(bytes32("desk"), 1 ether);
        vm.deal(buyer, 1 ether);
        vm.prank(buyer);
        market.buy{value: 1 ether}(id);
        assertEq(seller.balance, 0);
        assertEq(address(market).balance, 1 ether);

        vm.prank(buyer);
        market.release(id);
        assertEq(seller.balance, 1 ether);
        assertEq(address(market).balance, 0);
    }

    function test_seller_can_refund_before_release() public {
        vm.prank(seller);
        uint256 id = market.list(bytes32("desk"), 1 ether);
        vm.deal(buyer, 1 ether);
        vm.prank(buyer);
        market.buy{value: 1 ether}(id);
        vm.prank(seller);
        market.refund(id);
        assertEq(buyer.balance, 1 ether);
    }

    function test_buyer_also_needs_a_qie_id() public {
        vm.prank(seller);
        uint256 id = market.list(bytes32("desk"), 1 ether);
        vm.deal(stranger, 1 ether);
        vm.prank(stranger);
        vm.expectRevert(VerifiedMarket.NeedsQieId.selector);
        market.buy{value: 1 ether}(id);
    }
}
