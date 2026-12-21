// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {CommunityVote} from "../src/CommunityVote.sol";

contract CommunityVoteTest is Test {
    CommunityVote internal vote;
    address internal alice = makeAddr("alice");
    address internal bob = makeAddr("bob");

    function setUp() public {
        vote = new CommunityVote();
    }

    function test_one_vote_each_and_a_public_tally() public {
        uint256 id = vote.propose(bytes32("menu"), 1 days);
        vm.prank(alice);
        vote.vote(id, true);
        vm.prank(alice);
        vm.expectRevert(CommunityVote.AlreadyVoted.selector);
        vote.vote(id, false);
        vm.prank(bob);
        vote.vote(id, false);

        (,, , uint32 yesVotes, uint32 noVotes, bool closed, bool passed) = vote.proposal(id);
        assertEq(yesVotes, 1);
        assertEq(noVotes, 1);
        assertFalse(closed);
        assertFalse(passed);
    }

    function test_close_waits_for_the_deadline() public {
        uint256 id = vote.propose(bytes32("menu"), 1 days);
        vm.expectRevert(CommunityVote.StillOpen.selector);
        vote.close(id);
        vm.warp(block.timestamp + 1 days + 1);
        vote.close(id);
        (,,,,, bool closed,) = vote.proposal(id);
        assertTrue(closed);
        vm.expectRevert(CommunityVote.VotingClosed.selector);
        vm.prank(alice);
        vote.vote(id, true);
    }

    function test_yes_wins_when_it_leads() public {
        uint256 id = vote.propose(bytes32("menu"), 1 days);
        vm.prank(alice);
        vote.vote(id, true);
        (,,,,,, bool passed) = vote.proposal(id);
        assertTrue(passed);
    }

    function test_empty_title_is_refused() public {
        vm.expectRevert(CommunityVote.EmptyTitle.selector);
        vote.propose(bytes32(0), 1 days);
    }
}
