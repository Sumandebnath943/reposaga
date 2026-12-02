// RepoSaga v5 — Ensemble 5-Panel Demo Chronicle
// Immediately showcases multi-row Wally Wood layouts, 16 personified character archetypes, and comedic beats.

export function getDemoStory() {
  const cast = {
    builder: { name: 'Maya', actorType: 'builder', role: 'Lead Builder', blurb: 'Swore this would be a chill weekend project.' },
    sidekick: { name: 'Ducky', actorType: 'duck', role: 'Rubber Duck Critic', blurb: 'Judges every bold 2 AM rewrite silently.' },
    villain: { name: 'Glitch', actorType: 'bug_gremlin', role: 'Chaos Gremlin', blurb: 'Only wakes up during live demos.' },
    ensemble: ['server_box', 'test_inspector', 'coffee_goblin', 'branch_ghost'],
    ensembleCards: [
      { name: 'Prod Server', actorType: 'server_box', role: 'Smoking Rack', blurb: 'Runs fine locally, catches fire in prod.' },
      { name: 'Inspector Test', actorType: 'test_inspector', role: 'Strict Auditor', blurb: 'Blows a whistle at every edge case.' },
      { name: '3AM Espresso', actorType: 'coffee_goblin', role: 'Midnight Enabler', blurb: 'Whispered "rewrite the engine" at 2:41 AM.' },
    ],
  };

  return {
    meta: {
      repoName: 'project-phoenix',
      issueTitle: 'PHOENIX: NOTHING IS ON FIRE (YET)',
      repoPath: 'demo://project-phoenix',
      totalCommits: 48,
      totalAuthors: 4,
      totalFiles: 37,
      totalPanels: 10,
      totalAdded: 14820,
      totalDeleted: 6390,
      dateStart: '2026-06-04',
      dateEnd: '2026-11-28',
      genre: 'ENSEMBLE COMEDY',
      tagline: 'Six months of overconfident commits, smoking servers, angry test inspectors, and one glorious 3 AM espresso hallucination.',
      issueNumber: 1,
      generatedAt: new Date().toISOString(),
      isDemo: true,
    },
    cast,
    authors: [
      { name: 'Maya Chen', commits: 21, added: 7420, deleted: 3180, title: 'Lead Author' },
      { name: 'Devon Park', commits: 14, added: 4210, deleted: 1890, title: 'Bug Hunter' },
      { name: 'Sora Patel', commits: 9, added: 2640, deleted: 980, title: 'Night Owl' },
    ],
    characters: [
      { path: 'src/engine/syncWorker.ts', basename: 'syncWorker.ts', ext: '.ts', archetype: 'Core Weaver', archetypeIcon: 'spark', commits: 24, added: 3420, deleted: 1940, fixCommits: 9, lateNightCommits: 5, isDeleted: false, isProtagonist: true, fixRatio: 0.38, traits: ['STAR', 'BATTLE-SCARRED', 'NIGHT OWL'], bio: 'Starred in 24 commits, 9 bug emergencies, and 5 midnight rewrites.', chapterActivity: [12, 12], seed: 918273 },
      { path: 'server/gateway.py', basename: 'gateway.py', ext: '.py', archetype: 'Backend Knight', archetypeIcon: 'sword', commits: 14, added: 1290, deleted: 440, fixCommits: 6, lateNightCommits: 2, isDeleted: false, isProtagonist: false, fixRatio: 0.42, traits: ['BATTLE-SCARRED'], bio: 'Survived 6 urgent production patches while emitting light smoke.', chapterActivity: [7, 7], seed: 551029 },
      { path: 'tests/syncWorker.test.ts', basename: 'syncWorker.test.ts', ext: '.ts', archetype: 'Test Sentinel', archetypeIcon: 'shield', commits: 13, added: 1640, deleted: 310, fixCommits: 3, lateNightCommits: 0, isDeleted: false, isProtagonist: false, fixRatio: 0.23, traits: ['SCENE STEALER'], bio: 'Recruited after the duplicate-packet scandal and never relaxed again.', chapterActivity: [5, 8], seed: 338912 },
    ],
    duos: [
      { fileA: 'src/engine/syncWorker.ts', fileB: 'tests/syncWorker.test.ts', baseA: 'syncWorker.ts', baseB: 'syncWorker.test.ts', coChanges: 11, bondStrength: 85, label: 'TWIN SOULS' },
    ],
    chapters: [
      {
        id: 'chapter-1', number: 1, layoutId: 'vertical_tower_left', title: 'ARC I: THE "CHILL WEEKEND" LIE', subtitle: 'How a 5-minute prototype woke up Prod Server and Inspector Test', dateStart: '2026-06-04', dateEnd: '2026-08-19', commitCount: 24, added: 8120, deleted: 1940,
        panels: [
          { id: 'panel-1-1', chapterNumber: 1, area: 'p1', shape: 'tall', beatRole: 'setup', sfx: 'SPARK!', badge: 'ORIGIN', narratorBox: 'JUNE 4TH. DANGEROUS OPTIMISM.', headline: 'Famous Last Words', dialogue: [{ speaker: 'Maya', text: 'Tiny weekend sync app! Clean, calm, zero drama.' }, { speaker: 'Ducky', text: 'Recording this for the tribunal.' }], caption: 'Maya kicked off Project Phoenix.', scene: { composition: 'two_shot_banter', setting: 'rooftop_sunrise', mood: 'golden_hour', actor1: 'builder', actor2: 'duck', emotion: 'celebrating', emotion2: 'deadpan' }, commitHash: 'a1b2c3d', author: 'Maya Chen', date: '2026-06-04', hour: 14, added: 1240, deleted: 0, rawMessage: 'feat: initial prototype with live canvas & sync worker' },
          { id: 'panel-1-2', chapterNumber: 1, area: 'p2', shape: 'wide', beatRole: 'escalation', sfx: 'KRA-POW!', badge: 'CHAOS ERUPTS', narratorBox: 'TWO HOURS LATER IN PRODUCTION...', headline: 'Duplicate Packet Stampede', dialogue: [{ speaker: 'Glitch', text: 'Reconnect twice?! Free infinite packets for everyone!' }, { speaker: 'Prod Server', text: 'MY RACK IS MELTING! CALL AN ADULT!' }], caption: 'One double-reconnect sent Glitch sprinting through Prod Server.', scene: { composition: 'action_chase', setting: 'server_bunker', mood: 'crimson_alert', actor1: 'bug_gremlin', actor2: 'server_box', emotion: 'fierce', emotion2: 'panicked' }, commitHash: '9c8d7e6', author: 'Devon Park', date: '2026-07-12', hour: 19, added: 195, deleted: 140, rawMessage: 'fix: stop duplicate queue flush when socket reconnects twice' },
          { id: 'panel-1-3', chapterNumber: 1, area: 'p3', shape: 'narrow', beatRole: 'reaction', sfx: 'GASP!', badge: 'REACTION', narratorBox: '02:41 AM. ONE SWEAT DROP.', headline: 'The Realization', dialogue: [{ speaker: 'Maya', text: 'Wait... I pushed experimental to main, didn’t I?' }], caption: 'The deploy banner turned neon red.', scene: { composition: 'extreme_closeup_eyes', setting: 'midnight_desk', mood: 'midnight_neon', actor1: 'builder', actor2: null, emotion: 'shocked' }, commitHash: 'e4f5a6b', author: 'Sora Patel', date: '2026-06-18', hour: 2, added: 680, deleted: 120, rawMessage: 'style: ink outlines, halftone grain, and snapping guides' },
          { id: 'panel-1-4', chapterNumber: 1, area: 'p4', shape: 'narrow', beatRole: 'punchline', sfx: 'BA-DUM!', badge: 'PUNCHLINE', narratorBox: 'AT THE COFFEE MACHINE.', headline: 'Not Helping', dialogue: [{ speaker: '3AM Espresso', text: 'Drink another cup. Rewriting at 3 AM is genius.' }], caption: '3AM Espresso always wins.', scene: { composition: 'deadpan_beat', setting: 'midnight_desk', mood: 'electric_violet', actor1: 'coffee_goblin', actor2: null, emotion: 'smug' }, commitHash: 'f1e2d3c', author: 'Maya Chen', date: '2026-08-19', hour: 3, added: 1980, deleted: 1140, rawMessage: 'refactor: rewrite syncWorker around immutable state snapshots' },
        ],
      },
      {
        id: 'chapter-2', number: 2, layoutId: 'inset_reaction_spread', title: 'ARC II: INSPECTOR TEST & LAUNCH DAY', subtitle: '42 green tests, one haunted legacy file, and a dramatic v1.0 liftoff', dateStart: '2026-09-28', dateEnd: '2026-11-28', commitCount: 24, added: 6700, deleted: 4450,
        panels: [
          { id: 'panel-2-1', chapterNumber: 2, area: 'p1', shape: 'wide', beatRole: 'escalation', sfx: 'WHISTLE!', badge: 'INSPECTION', narratorBox: 'INSPECTOR TEST LOCKS THE MERGE GATE!', headline: '42 Fuzz Tests Demand Tribute', dialogue: [{ speaker: 'Inspector Test', text: 'Nobody merges until all 42 offline edge cases pass!' }, { speaker: 'Glitch', text: 'Aw man, you checked concurrency too?! Unfair!' }], caption: 'Inspector Test cornered Glitch at the gate.', scene: { composition: 'vs_clash', setting: 'blueprint_lab', mood: 'mint_fresh', actor1: 'test_inspector', actor2: 'bug_gremlin', emotion: 'fierce', emotion2: 'panicked' }, commitHash: '5d4e3f2', author: 'Devon Park', date: '2026-10-29', hour: 17, added: 890, deleted: 110, rawMessage: 'test: fuzz concurrent offline edits & conflict resolution' },
          { id: 'panel-2-2', chapterNumber: 2, area: 'p2', shape: 'inset', beatRole: 'reaction', sfx: 'TICK!', badge: 'COUNTDOWN', narratorBox: 'ZERO MINUTES LEFT', headline: 'Don’t Blink', dialogue: [{ speaker: 'Ducky', text: 'Hide the console tab. Nobody blink.' }], caption: '', scene: { composition: 'deadpan_beat', setting: 'launch_pad', mood: 'sunset_coral', actor1: 'duck', actor2: null, emotion: 'deadpan' }, commitHash: '1a9b8c7', author: 'Maya Chen', date: '2026-11-28', hour: 10, added: 310, deleted: 45, rawMessage: 'release: v1.0.0 — Phoenix takes flight!' },
          { id: 'panel-2-3', chapterNumber: 2, area: 'p3', shape: 'wide', beatRole: 'punchline', sfx: 'SHIP IT!', badge: 'SEASON FINALE', narratorBox: 'V1.0.0 IS LIVE. ZERO ERRORS. MAXIMUM CHAOS.', headline: 'Victory Lap', dialogue: [{ speaker: 'Maya', text: 'IT SHIPPED! Everybody act natural!' }, { speaker: 'Prod Server', text: 'Cool—now brace for 10,000 concurrent users!' }], caption: 'v1.0.0 launched cleanly right as traffic kicked down the door.', scene: { composition: 'crowd_chaos', setting: 'rooftop_sunrise', mood: 'golden_hour', actor1: 'builder', actor2: 'server_box', emotion: 'celebrating', emotion2: 'panicked' }, commitHash: '1a9b8c7', author: 'Maya Chen', date: '2026-11-28', hour: 10, added: 310, deleted: 45, rawMessage: 'release: v1.0.0 — Phoenix takes flight!' },
        ],
      },
    ],
    timeline: [
      { index: 0, hash: 'a1b2c3d', date: '2026-06-04', author: 'Maya Chen', subject: 'feat: initial prototype with live canvas', added: 1240, deleted: 0, churn: 1240, chapterNumber: 1, panelId: 'panel-1-1' },
      { index: 1, hash: '9c8d7e6', date: '2026-07-12', author: 'Devon Park', subject: 'fix: stop duplicate queue flush on reconnect', added: 195, deleted: 140, churn: 335, chapterNumber: 1, panelId: 'panel-1-2' },
      { index: 2, hash: '7a6b5c4', date: '2026-09-02', author: 'Devon Park', subject: 'Revert "perf: experimental zero-copy binary frame packer"', added: 210, deleted: 540, churn: 750, chapterNumber: 1, panelId: 'panel-1-3' },
      { index: 3, hash: '3b2a1c9', date: '2026-09-28', author: 'Maya Chen', subject: 'chore: delete legacy v1Parser and dead fallback adapters', added: 95, deleted: 1640, churn: 1735, chapterNumber: 2, panelId: 'panel-2-1' },
      { index: 4, hash: '5d4e3f2', date: '2026-10-29', author: 'Devon Park', subject: 'test: fuzz concurrent offline edits & conflict resolution', added: 890, deleted: 110, churn: 1000, chapterNumber: 2, panelId: 'panel-2-2' },
      { index: 5, hash: '1a9b8c7', date: '2026-11-28', author: 'Maya Chen', subject: 'release: v1.0.0 — Phoenix takes flight!', added: 310, deleted: 45, churn: 355, chapterNumber: 2, panelId: 'panel-2-5' },
    ],
  };
}
