# Recovery checklist

Source history covers code and public exercises only. Database backups are not scheduled or verified in this release. Before admitting students, use the hosting account’s single-database export for the new LMS database only. Store a protected encrypted copy outside web paths. Do not copy credentials to tickets or repositories. Plan seven daily and four weekly snapshots subject to consent, capacity and deletion policy.

Test in an empty dedicated scratch database, never a shared production restore. Check table counts, a synthetic attempt and released marks. Rebuild the private configuration separately and rotate sessions. For a code rollback use the prior verified Git revision and restore only LMS public assets, private app code and templates. Do not replace the private instance folder. Check schema compatibility first. Hold writes and obtain owner approval before any rollback that could discard records.
