// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {RestaurantLoyalty} from "../src/RestaurantLoyalty.sol";

contract RestaurantLoyaltyTest is Test {
    RestaurantLoyalty internal loyalty;
    address internal restaurant = makeAddr("restaurant");
    address internal diner = makeAddr("diner");

    function setUp() public {
        loyalty = new RestaurantLoyalty(restaurant);
    }

    function test_earn_and_redeem() public {
        vm.prank(restaurant);
        loyalty.earn(diner, 40);
        assertEq(loyalty.balanceOf(diner), 40);
        assertEq(loyalty.totalIssued(), 40);

        vm.prank(diner);
        loyalty.redeem(15);
        assertEq(loyalty.balanceOf(diner), 25);
        assertEq(loyalty.totalRedeemed(), 15);
    }

    function test_only_the_restaurant_issues_points() public {
        vm.prank(diner);
        vm.expectRevert(RestaurantLoyalty.NotOwner.selector);
        loyalty.earn(diner, 1);
    }

    function test_cannot_redeem_more_than_the_balance() public {
        vm.prank(restaurant);
        loyalty.earn(diner, 5);
        vm.prank(diner);
        vm.expectRevert(abi.encodeWithSelector(RestaurantLoyalty.InsufficientPoints.selector, 5, 6));
        loyalty.redeem(6);
    }

    function test_zero_values_are_refused() public {
        vm.expectRevert(RestaurantLoyalty.ZeroAddress.selector);
        new RestaurantLoyalty(address(0));
        vm.prank(restaurant);
        vm.expectRevert(RestaurantLoyalty.ZeroAmount.selector);
        loyalty.earn(diner, 0);
    }
}
