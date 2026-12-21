// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {ChainGame} from "../src/ChainGame.sol";

contract ChainGameTest is Test {
    ChainGame internal game;
    address internal player = makeAddr("player");
    address internal friend = makeAddr("friend");

    function setUp() public {
        game = new ChainGame();
    }

    function test_join_play_and_cooldown() public {
        vm.startPrank(player);
        game.join();
        game.play();
        vm.expectRevert();
        game.play();
        vm.warp(block.timestamp + 60);
        game.play();
        vm.stopPrank();
        (uint32 score, uint32 assets,, bool joined) = game.players(player);
        assertTrue(joined);
        assertEq(score, 20);
        assertEq(assets, 1);
    }

    function test_every_thirty_points_mints_an_asset() public {
        vm.startPrank(player);
        game.join();
        game.play();
        vm.warp(block.timestamp + 60);
        game.play();
        vm.warp(block.timestamp + 60);
        game.play();
        vm.stopPrank();
        (uint32 score, uint32 assets,,) = game.players(player);
        assertEq(score, 30);
        assertEq(assets, 2);
    }

    function test_assets_transfer_and_score_stays() public {
        vm.prank(player);
        game.join();
        vm.prank(friend);
        game.join();
        vm.prank(player);
        game.transferAsset(friend, 1);
        (, uint32 playerAssets,,) = game.players(player);
        (, uint32 friendAssets,,) = game.players(friend);
        assertEq(playerAssets, 0);
        assertEq(friendAssets, 2);
        (uint32 score,,,) = game.players(player);
        assertEq(score, 0);
    }

    function test_cannot_join_twice() public {
        vm.startPrank(player);
        game.join();
        vm.expectRevert(ChainGame.AlreadyJoined.selector);
        game.join();
        vm.stopPrank();
    }
}
