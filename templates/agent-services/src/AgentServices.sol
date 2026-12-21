// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// @title AgentServices
/// @notice OctopusWork-compatible jobs. A reviewer can read the job id, the
///         client, the agent, the amount and the status.
contract AgentServices {
    enum Status { None, Open, Accepted, Completed, Cancelled }

    struct Job {
        address client;
        address agent;
        uint96 amount;
        Status status;
        bytes32 brief;
    }

    uint256 public nextId;
    mapping(uint256 => Job) public jobs;

    event JobPosted(uint256 indexed id, address indexed client, uint256 amount, bytes32 brief);
    event JobAccepted(uint256 indexed id, address indexed agent);
    event JobCompleted(uint256 indexed id, address indexed agent, uint256 amount);
    event JobCancelled(uint256 indexed id);

    error ZeroAmount();
    error EmptyBrief();
    error UnknownJob();
    error WrongStatus();
    error NotClient();
    error AgentIsClient();
    error TransferFailed();

    function post(bytes32 brief) external payable returns (uint256 id) {
        if (brief == bytes32(0)) revert EmptyBrief();
        if (msg.value == 0 || msg.value > type(uint96).max) revert ZeroAmount();
        id = ++nextId;
        jobs[id] = Job({
            client: msg.sender,
            agent: address(0),
            amount: uint96(msg.value),
            status: Status.Open,
            brief: brief
        });
        emit JobPosted(id, msg.sender, msg.value, brief);
    }

    function accept(uint256 id) external {
        Job storage job = jobs[id];
        if (job.client == address(0)) revert UnknownJob();
        if (job.status != Status.Open) revert WrongStatus();
        if (msg.sender == job.client) revert AgentIsClient();
        job.agent = msg.sender;
        job.status = Status.Accepted;
        emit JobAccepted(id, msg.sender);
    }

    function complete(uint256 id) external {
        Job storage job = jobs[id];
        if (job.status != Status.Accepted) revert WrongStatus();
        if (msg.sender != job.client) revert NotClient();
        job.status = Status.Completed;
        (bool ok,) = job.agent.call{value: job.amount}("");
        if (!ok) revert TransferFailed();
        emit JobCompleted(id, job.agent, job.amount);
    }

    function cancel(uint256 id) external {
        Job storage job = jobs[id];
        if (job.status != Status.Open) revert WrongStatus();
        if (msg.sender != job.client) revert NotClient();
        job.status = Status.Cancelled;
        (bool ok,) = job.client.call{value: job.amount}("");
        if (!ok) revert TransferFailed();
        emit JobCancelled(id);
    }
}
