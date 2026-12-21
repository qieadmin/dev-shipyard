// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {ProductAuth} from "../src/ProductAuth.sol";

contract ProductAuthTest is Test {
    ProductAuth internal auth;
    address internal brand = makeAddr("brand");
    address internal buyer = makeAddr("buyer");
    bytes32 internal id = bytes32("sku-100");

    function setUp() public {
        auth = new ProductAuth();
    }

    function test_register_transfer_and_note() public {
        vm.prank(brand);
        auth.register(id);
        vm.prank(brand);
        auth.transfer(id, buyer);
        vm.prank(buyer);
        auth.record(id, bytes32("unboxed"));

        (address brand_, address holder, uint32 updates, uint256 notes, bool genuine) = auth.authenticate(id);
        assertEq(brand_, brand);
        assertEq(holder, buyer);
        assertEq(updates, 3);
        assertEq(notes, 1);
        assertTrue(genuine);
    }

    function test_only_the_holder_transfers() public {
        vm.prank(brand);
        auth.register(id);
        vm.prank(buyer);
        vm.expectRevert(ProductAuth.NotHolder.selector);
        auth.transfer(id, buyer);
    }

    function test_unknown_code_is_not_genuine() public view {
        (,,,, bool genuine) = auth.authenticate(bytes32("missing"));
        assertFalse(genuine);
    }

    function test_a_code_is_registered_once() public {
        vm.prank(brand);
        auth.register(id);
        vm.prank(brand);
        vm.expectRevert(ProductAuth.AlreadyRegistered.selector);
        auth.register(id);
    }
}
