# ADR 002: Save System

## Status
Pending / Under Review

## Description
This document will define how the game handles data persistence. Once a decision is made, this file will be updated to include the chosen method, the alternatives considered, and the technical justification.

## Current State
- Nothing is saved yet: the file `data/data_user/User.js` exists but is empty.
- The game only **reads** JSON data: the menu layouts in `data/data_game/*.json` (with Jackson, through the `GameData` singleton) and the characters in `assets/sprites/<name>/<name>_actions.v2.json` (with the libGDX `JsonReader`).
- A future save system can follow the same approach (JSON in `data/data_user/`).

## Expected Content
The final ADR should answer the following:
- **What needs to be saved?** (e.g., High scores, unlocked characters, player settings).
- **Storage Format**: Should we use a plain text file, JSON, XML, or a local database like SQLite?
- **Implementation**: How will the data be read and written to the disk?
- **Security**: Do we need to encrypt the save files to prevent cheating?