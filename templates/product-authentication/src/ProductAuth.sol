// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

/// @title ProductAuth
/// @notice A brand registers a product code. Anyone can read who holds it.
contract ProductAuth {
    struct Product {
        address brand;
        address holder;
        uint32 updates;
    }

    mapping(bytes32 => Product) private _products;
    mapping(bytes32 => bytes32[]) private _notes;

    event Registered(bytes32 indexed id, address indexed brand);
    event Transferred(bytes32 indexed id, address indexed from, address indexed to);
    event Noted(bytes32 indexed id, bytes32 note);

    error EmptyId();
    error AlreadyRegistered();
    error UnknownProduct();
    error NotHolder();
    error ZeroAddress();

    function register(bytes32 id) external {
        if (id == bytes32(0)) revert EmptyId();
        if (_products[id].brand != address(0)) revert AlreadyRegistered();
        _products[id] = Product({brand: msg.sender, holder: msg.sender, updates: 1});
        emit Registered(id, msg.sender);
    }

    function transfer(bytes32 id, address to) external {
        if (to == address(0)) revert ZeroAddress();
        Product storage product = _products[id];
        if (product.brand == address(0)) revert UnknownProduct();
        if (msg.sender != product.holder) revert NotHolder();
        address from = product.holder;
        product.holder = to;
        product.updates += 1;
        emit Transferred(id, from, to);
    }

    function record(bytes32 id, bytes32 note) external {
        Product storage product = _products[id];
        if (product.brand == address(0)) revert UnknownProduct();
        if (msg.sender != product.brand && msg.sender != product.holder) revert NotHolder();
        if (note == bytes32(0)) revert EmptyId();
        _notes[id].push(note);
        product.updates += 1;
        emit Noted(id, note);
    }

    function authenticate(bytes32 id)
        external
        view
        returns (address brand, address holder, uint32 updates, uint256 notes, bool genuine)
    {
        Product storage product = _products[id];
        return (product.brand, product.holder, product.updates, _notes[id].length, product.brand != address(0));
    }
}
