import assert from 'node:assert/strict';
import fs from 'node:fs';
const source = fs.readFileSync(new URL('./worker.js', import.meta.url), 'utf8');
const { indiaDay, repoFromSubmission } = await import(`data:text/javascript,${encodeURIComponent(source)}`);
assert.equal(indiaDay(new Date('2026-12-05T16:30:00Z')), '2026-12-05');
assert.equal(indiaDay(new Date('2026-12-05T18:31:00Z')), '2026-12-06');
assert.equal(repoFromSubmission('https://github.com/dipakpardeshi7/LearningATB15xJavaPrograms.git'), 'dipakpardeshi7/LearningATB15xJavaPrograms');
assert.equal(repoFromSubmission('https://github.com/user/repo/blob/main/exercise.js'), 'user/repo');
assert.equal(repoFromSubmission('https://example.com/user/repo'), null);
console.log('Cloudflare repository check passed');

