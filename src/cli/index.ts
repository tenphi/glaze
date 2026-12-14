#!/usr/bin/env node
/** The `glaze` bin: runs `main` on the process arguments and exits with its code. */
import { main } from './main';

process.exitCode = await main(process.argv.slice(2));
