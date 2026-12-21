// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// @title CommunityVote
/// @notice One vote per address. The tally is public, and the proposal closes after its deadline.
contract CommunityVote {
    struct Proposal {
        address creator;
        bytes32 title;
        uint64 deadline;
        uint32 yesVotes;
        uint32 noVotes;
        bool closed;
    }

    uint256 public nextId;
    mapping(uint256 => Proposal) private _proposals;
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    event Proposed(uint256 indexed id, address indexed creator, bytes32 title, uint64 deadline);
    event Voted(uint256 indexed id, address indexed voter, bool yes);
    event Closed(uint256 indexed id);

    error EmptyTitle();
    error BadDuration();
    error UnknownProposal();
    error VotingClosed();
    error AlreadyVoted();
    error StillOpen();

    function propose(bytes32 title, uint64 duration) external returns (uint256 id) {
        if (title == bytes32(0)) revert EmptyTitle();
        if (duration == 0 || duration > 30 days) revert BadDuration();
        id = ++nextId;
        uint64 deadline = uint64(block.timestamp) + duration;
        _proposals[id] = Proposal({
            creator: msg.sender,
            title: title,
            deadline: deadline,
            yesVotes: 0,
            noVotes: 0,
            closed: false
        });
        emit Proposed(id, msg.sender, title, deadline);
    }

    function vote(uint256 id, bool yes) external {
        Proposal storage item = _proposals[id];
        if (item.creator == address(0)) revert UnknownProposal();
        if (item.closed || block.timestamp > item.deadline) revert VotingClosed();
        if (hasVoted[id][msg.sender]) revert AlreadyVoted();
        hasVoted[id][msg.sender] = true;
        if (yes) item.yesVotes += 1;
        else item.noVotes += 1;
        emit Voted(id, msg.sender, yes);
    }

    function close(uint256 id) external {
        Proposal storage item = _proposals[id];
        if (item.creator == address(0)) revert UnknownProposal();
        if (block.timestamp <= item.deadline) revert StillOpen();
        if (item.closed) return;
        item.closed = true;
        emit Closed(id);
    }

    function proposal(uint256 id)
        external
        view
        returns (
            address creator,
            bytes32 title,
            uint64 deadline,
            uint32 yesVotes,
            uint32 noVotes,
            bool closed,
            bool passed
        )
    {
        Proposal storage item = _proposals[id];
        if (item.creator == address(0)) revert UnknownProposal();
        return (
            item.creator,
            item.title,
            item.deadline,
            item.yesVotes,
            item.noVotes,
            item.closed,
            item.yesVotes > item.noVotes
        );
    }
}
