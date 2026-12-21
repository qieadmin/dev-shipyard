// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {AgentServices} from "../src/AgentServices.sol";

contract AgentServicesTest is Test {
    AgentServices internal jobs;
    address internal client = makeAddr("client");
    address internal agent = makeAddr("agent");

    function setUp() public {
        jobs = new AgentServices();
        vm.deal(client, 5 ether);
    }

    function test_post_accept_and_complete() public {
        vm.prank(client);
        uint256 id = jobs.post{value: 1 ether}(bytes32("review"));
        (address client_, address agent_, uint96 amount, AgentServices.Status status,) = jobs.jobs(id);
        assertEq(client_, client);
        assertEq(agent_, address(0));
        assertEq(amount, 1 ether);
        assertEq(uint256(status), uint256(AgentServices.Status.Open));

        vm.prank(agent);
        jobs.accept(id);
        vm.prank(client);
        jobs.complete(id);
        (, agent_, , status,) = jobs.jobs(id);
        assertEq(agent_, agent);
        assertEq(uint256(status), uint256(AgentServices.Status.Completed));
        assertEq(agent.balance, 1 ether);
    }

    function test_the_client_cannot_accept_their_own_job() public {
        vm.prank(client);
        uint256 id = jobs.post{value: 1 ether}(bytes32("review"));
        vm.prank(client);
        vm.expectRevert(AgentServices.AgentIsClient.selector);
        jobs.accept(id);
    }

    function test_cancel_refunds_an_open_job() public {
        vm.prank(client);
        uint256 id = jobs.post{value: 2 ether}(bytes32("review"));
        vm.prank(client);
        jobs.cancel(id);
        assertEq(client.balance, 5 ether);
        (, , , AgentServices.Status status,) = jobs.jobs(id);
        assertEq(uint256(status), uint256(AgentServices.Status.Cancelled));
    }

    function test_complete_requires_the_client() public {
        vm.prank(client);
        uint256 id = jobs.post{value: 1 ether}(bytes32("review"));
        vm.prank(agent);
        jobs.accept(id);
        vm.prank(agent);
        vm.expectRevert(AgentServices.NotClient.selector);
        jobs.complete(id);
    }
}
