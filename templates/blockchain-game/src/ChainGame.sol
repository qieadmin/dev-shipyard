// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// @title ChainGame
/// @notice A player joins, earns a score, and owns assets they can transfer.
contract ChainGame {
    uint256 public constant COOLDOWN = 60;

    struct Player {
        uint32 score;
        uint32 assets;
        uint64 lastPlay;
        bool joined;
    }

    mapping(address => Player) public players;

    event Joined(address indexed player);
    event Played(address indexed player, uint32 score, uint32 assets);
    event AssetTransferred(address indexed from, address indexed to, uint32 amount);

    error AlreadyJoined();
    error NotPlaying();
    error CoolingDown(uint256 readyAt);
    error InsufficientAssets(uint32 have, uint32 need);
    error ZeroAddress();

    function join() external {
        Player storage player = players[msg.sender];
        if (player.joined) revert AlreadyJoined();
        player.joined = true;
        player.assets = 1;
        emit Joined(msg.sender);
    }

    function play() external {
        Player storage player = players[msg.sender];
        if (!player.joined) revert NotPlaying();
        if (player.lastPlay != 0 && block.timestamp < uint256(player.lastPlay) + COOLDOWN) {
            revert CoolingDown(uint256(player.lastPlay) + COOLDOWN);
        }
        player.lastPlay = uint64(block.timestamp);
        player.score += 10;
        if (player.score % 30 == 0) player.assets += 1;
        emit Played(msg.sender, player.score, player.assets);
    }

    function transferAsset(address to, uint32 amount) external {
        if (to == address(0) || to == msg.sender) revert ZeroAddress();
        Player storage from = players[msg.sender];
        Player storage dest = players[to];
        if (!from.joined || !dest.joined) revert NotPlaying();
        if (amount == 0 || from.assets < amount) revert InsufficientAssets(from.assets, amount);
        from.assets -= amount;
        dest.assets += amount;
        emit AssetTransferred(msg.sender, to, amount);
    }
}
