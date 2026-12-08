// Starts the engine with this game's settings and rules. Nothing to edit here.
import { start } from './engine/game.js';
import { config } from './game/config.js';
import * as play from './game/play.js';

start(config, play);
