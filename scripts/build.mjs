import { checkBoundaries } from './check-boundaries.mjs';

const problems = checkBoundaries();
if (problems.length) {
  console.error(problems.join('\n'));
} else {
  console.error('The Figma plugin build is pending the T0.4 manifest and UI entry points.');
}
process.exitCode = 1;
