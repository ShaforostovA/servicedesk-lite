# Удаление статей (архивирование)

1. Остановить Nuxt. Сохранить резервную копию БД. Docker оставить запущенным.
2. Распаковать архив в корень `servicedesk-lite-server`.
3. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/db.ps1 migrate`
4. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/db.ps1 check`
5. `npm test`, `npx nuxt typecheck`, `npm run build`.
6. `npm run dev -- --host 127.0.0.1`.

Создать тестовую статью, отменить удаление, затем подтвердить. Статья должна исчезнуть; в журнале действий появляется `knowledge.archive`. Проверить отказ для роли без `knowledge.manage`. Не запускать HTTP-тесты на демонстрационной БД. Восстановление из архива через UI пока не реализовано.
