// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {Certificates} from "../src/Certificates.sol";

contract CertificatesTest is Test {
    Certificates internal certs;
    address internal school = makeAddr("school");
    address internal grad = makeAddr("grad");
    bytes32 internal title = bytes32("intro-course");

    function setUp() public {
        certs = new Certificates(school);
    }

    function test_issue_verify_and_revoke() public {
        vm.prank(school);
        uint256 id = certs.issue(grad, title);
        (address recipient, bytes32 stored, address issuer_, bool valid, uint64 issuedAt) = certs.verify(id);
        assertEq(recipient, grad);
        assertEq(stored, title);
        assertEq(issuer_, school);
        assertTrue(valid);
        assertEq(issuedAt, block.timestamp);

        vm.prank(school);
        certs.revoke(id);
        (,,, valid,) = certs.verify(id);
        assertFalse(valid);

        vm.prank(school);
        vm.expectRevert(Certificates.AlreadyRevoked.selector);
        certs.revoke(id);
    }

    function test_only_the_issuer_writes() public {
        vm.prank(grad);
        vm.expectRevert(Certificates.NotIssuer.selector);
        certs.issue(grad, title);
    }

    function test_unknown_certificate() public {
        vm.expectRevert(Certificates.UnknownCertificate.selector);
        certs.verify(1);
    }

    function test_empty_title_is_refused() public {
        vm.prank(school);
        vm.expectRevert(Certificates.EmptyTitle.selector);
        certs.issue(grad, bytes32(0));
    }
}
