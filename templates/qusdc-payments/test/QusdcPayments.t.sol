// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {IERC20, QusdcPayments} from "../src/QusdcPayments.sol";

contract MockQusdc {
    uint8 public constant decimals = 6;
    uint256 public feeBps;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    function mint(address to, uint256 amount) external {
        balanceOf[to] += amount;
    }

    function setFee(uint256 bps) external {
        feeBps = bps;
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        _move(msg.sender, to, amount);
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        allowance[from][msg.sender] -= amount;
        _move(from, to, amount);
        return true;
    }

    function _move(address from, address to, uint256 amount) private {
        uint256 fee = (amount * feeBps) / 10_000;
        balanceOf[from] -= amount;
        balanceOf[to] += amount - fee;
    }
}

contract QusdcPaymentsTest is Test {
    MockQusdc internal usdc;
    QusdcPayments internal pay;
    address internal shop = makeAddr("shop");
    address internal buyer = makeAddr("buyer");
    bytes32 internal constant REQUEST = bytes32("order-1042");

    function setUp() public {
        usdc = new MockQusdc();
        pay = new QusdcPayments(IERC20(address(usdc)));
        usdc.mint(buyer, 100e6);
        vm.prank(buyer);
        usdc.approve(address(pay), type(uint256).max);
    }

    function test_a_request_is_paid_once_in_6_decimal_units() public {
        vm.prank(shop);
        pay.requestPayment(REQUEST, 25e6);
        vm.prank(buyer);
        pay.pay(REQUEST);
        (, uint96 amount, address payer, bool paid) = pay.requests(REQUEST);
        assertEq(amount, 25e6);
        assertEq(payer, buyer);
        assertTrue(paid);
        assertEq(usdc.balanceOf(shop), 25e6);
        assertEq(usdc.balanceOf(buyer), 75e6);

        vm.prank(buyer);
        vm.expectRevert(QusdcPayments.AlreadyPaid.selector);
        pay.pay(REQUEST);
    }

    function test_fee_on_transfer_is_refused() public {
        usdc.setFee(100);
        vm.prank(shop);
        pay.requestPayment(REQUEST, 25e6);
        vm.prank(buyer);
        vm.expectRevert(QusdcPayments.FeeOnTransferToken.selector);
        pay.pay(REQUEST);
        (, , , bool paid) = pay.requests(REQUEST);
        assertFalse(paid);
    }

    function test_duplicate_reference_is_refused() public {
        vm.prank(shop);
        pay.requestPayment(REQUEST, 1e6);
        vm.prank(shop);
        vm.expectRevert(QusdcPayments.AlreadyExists.selector);
        pay.requestPayment(REQUEST, 2e6);
    }
}
