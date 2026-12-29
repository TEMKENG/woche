# Python-Test- & Skript-Referenz (`tests/`)

> Automatisch generiert aus Modul- und Funktions-Docstrings durch `npm run docs:api`.

| Datei | Funktionen / Tests | Kurzbeschreibung |
|---|---:|---|
| `tests/audit.py` | 2 | Audit-Lauf: axe-core, Performance mit einem Jahr Daten, Screenshots. |
| `tests/conftest.py` | 16 | Gemeinsame Fixtures für die woche.-Testsuite. |
| `tests/readme_screenshots.py` | 6 | Erzeugt die Screenshots für die README aus der echten, laufenden App. |
| `tests/test_availability.py` | 4 | Verfügbarkeits-Layer: Kalender-Profile (Wochentags-Rahmen) & Abwesenheiten. |
| `tests/test_bow_wave.py` | 2 | Tests for the Multi-Week Bow-Wave Simulator & Wave-Breakers (`js/bow-wave.js`). |
| `tests/test_calendar.py` | 19 | Kalender und zeitliche Bindung: feste Termine (Uhrzeit + Dauer) und |
| `tests/test_cancel.py` | 2 | Stornieren: Anzeige, Planung, Fokus und Zeit bleiben getrennt. |
| `tests/test_categories.py` | 6 | Kategorien: die neuen Lebensbereiche (Reisen, Glaube, Behörden) sind |
| `tests/test_category_search.py` | 13 | Kategorien und Kategoriensuche. |
| `tests/test_changelog_day.py` | 7 | CHANGELOG nach Version und Übernahmetag (scripts/changelog-day.mjs). |
| `tests/test_completion_time.py` | 5 | Fix 1: Aufgabenabschluss erfordert vorherige Zeiterfassung ohne Doppelbuchung. |
| `tests/test_datetime.py` | 9 | Datums- und Zeitlogik aus app.js, direkt im Browser ausgewertet (Europe/Berlin). |
| `tests/test_day_band.py` | 5 | Tagesband mit Passform-Echo: reine Segmentberechnung (window.buildDayBand) |
| `tests/test_day_transition.py` | 21 | Automatischer Tageswechsel: die offene App springt nach Mitternacht selbst |
| `tests/test_day_week_search.py` | 10 | Suchfeld in Tages- und Wochenansicht: Beide Fokus-Panels haben dasselbe |
| `tests/test_deadline.py` | 18 | Fristen mit Kipppunkt: Eine Aufgabe kann optional eine Frist haben. |
| `tests/test_design.py` | 12 | Wochenblatt-Redesign: Designsystem, Dark Mode, Lesbarkeit und Bedienung. |
| `tests/test_dialog_concurrency.py` | 17 | Veraltete Aufgabendialoge (Priorität 1, Datenintegrität). |
| `tests/test_dialog_shortcut.py` | 13 | Fenster und Dialoge per Tastatur schließen: Esc wie bisher, dazu Alt+Q. |
| `tests/test_flows.py` | 39 | Abläufe in der laufenden App (Playwright, Edge). |
| `tests/test_focus_day_selector.py` | 9 | Auswahlfeld des Fokus auch in der Tagesansicht. |
| `tests/test_focus_resonance.py` | 3 | Tests for js/focus-resonance.js (Chronotype / Energy & Focus Resonance). |
| `tests/test_focus_search.py` | 10 | Suche im Fokusmodus (Wochenansicht): filtert sofort beim Tippen, ändert |
| `tests/test_focus_today.py` | 16 | Fokusmodus nur für heute: Auswählen und Starten geht ausschließlich mit |
| `tests/test_gap_pilot.py` | 16 | Lückenlotse: echte freie Lücken zwischen festen Terminen und welche |
| `tests/test_goal_dashboard.py` | 17 | Zielcockpit, Zielatlas und Ideenatlas: Modell, Oberfläche und Datenverträge. |
| `tests/test_goal_runway.py` | 4 | Tests für Feature-Discovery-Gewinner Runde 5: Ziel-Flugbahn & Sehendes Vorrats-Einplanen. |
| `tests/test_goals.py` | 5 | Tests for the Goals system (`Idee -> Ziel -> Aufgaben`). |
| `tests/test_icons.py` | 4 | Lokale Symbole, sichere Schlüssel und einmalige Vererbung. |
| `tests/test_ics_bridge.py` | 2 | Tests for the read-only RFC 5545 ICS parser & blocker storage (`js/ics-bridge.js`). |
| `tests/test_ideas.py` | 15 | Ideen-Inbox: Gedanken ohne Datum, Dauer und Priorität festhalten, getrennt |
| `tests/test_insights.py` | 15 | Wochen-Wetter: persönlicher Zeitfaktor, Kapazität und Prognose. |
| `tests/test_leporello.py` | 7 | Tests for Wochen-Leporello (`js/leporello.js` and week board UI integration). |
| `tests/test_optional_scheduling.py` | 4 | Tests für Fix 2: Optionale Aufgabenplanung innerhalb von Zielen und Ideen. |
| `tests/test_overdue_details.py` | 11 | Liegen gebliebene Aufgaben lassen sich öffnen, bearbeiten und neu planen – |
| `tests/test_phone_and_notes.py` | 4 | Handyzugriff und Darstellung mit getrennten Browserprofilen und Testdaten. |
| `tests/test_plan_impact.py` | 15 | Sehendes Umplanen & Echtzeit-Auswirkungs-Kompass (js/plan-impact.js). |
| `tests/test_planning_assistants.py` | 3 | Tests für Wochenfahrplan, Tagesdrehbuch und Wiedereinstiegs-Zettel. |
| `tests/test_quick_entry.py` | 14 | Schnellzeile: eine Zeile wird zur Aufgabe. |
| `tests/test_recurring.py` | 18 | Wiederkehrende Aufgaben: eine Regel (Serie), daraus abgeleitete Termine, |
| `tests/test_release_check.py` | 8 | Hinweis auf neue Versionen: In der App (Desktop ohne Updater, Android) fragt |
| `tests/test_rhythm_memory.py` | 21 | Wiederkehr-Gedächtnis (js/rhythm-memory.js): Dinge, die regelmäßig wieder- |
| `tests/test_schema_registry.py` | 1 | Tests für die zentrale Schema-Registry & Vorwärtskompatibilität. |
| `tests/test_server.py` | 18 | serve.ps1: Routen, Pfadprüfung, Shutdown-Schutz, Header, Port-Ausweichen. |
| `tests/test_server_restart.py` | 13 | Veralteter lokaler Server: start.bat/serve.ps1 ersetzt einen Server aus einem |
| `tests/test_shared_state.py` | 25 | Gemeinsamer lokaler Datenspeicher (Stufe 2): GET/PUT /api/state in serve.ps1. |
| `tests/test_state.py` | 14 | Persistenz: Laden, Normalisieren, Export/Import, beschädigte Daten. |
| `tests/test_sync_merge.py` | 22 | Revisionen und Merge (Stufe 1 der Synchronisierungsanalyse). |
| `tests/test_system_map.py` | 7 | Konsistenz der ICM-System-Map unter map/. |
| `tests/test_task_management_ux.py` | 16 | Aufgabenplanung, Kategorien und Titelkopie in der echten Anwendungsoberfläche. |
| `tests/test_time_tracking.py` | 24 | Zeiterfassung unabhängig vom Timer: Buchungen sind die einzige Wahrheit. |
| `tests/test_triage.py` | 31 | Weichenstellung: Liegengebliebenes bekommt in der Tagesansicht eine |
| `tests/test_triage_collapse.py` | 6 | Weichenstellung ein- und ausklappen. |
| `tests/test_validation.py` | 4 | Zod checks at load and import boundaries, without touching live data. |

---

## `tests/audit.py`

Audit-Lauf: axe-core, Performance mit einem Jahr Daten, Screenshots.

Aufruf:  python tests/audit.py
Ergebnis: tests/reports/axe.json, perf.json, screenshots/*.png

**Funktionen & Testfälle:** `year_of_data()`, `main()`

## `tests/conftest.py`

Gemeinsame Fixtures für die woche.-Testsuite.

Startet windows/serve.ps1 einmal pro Testlauf auf einem eigenen Port und liefert
für jeden Test einen frischen Browser-Kontext (eigener localStorage,
Zeitzone Europe/Berlin, Sprache de-DE).

**Funktionen & Testfälle:** `_free_test_port()`, `start_server()`, `wait_health()`, `stop_server()`, `server()`, `playwright_instance()`, `browser()`, `context()`, `page()`, `open_app()`, `wait_for_condition()`, `show_view()`, `confirm_completion()`, `task()`, `make_state()`, `stored()`

## `tests/readme_screenshots.py`

Erzeugt die Screenshots für die README aus der echten, laufenden App.

    cd tests
    python readme_screenshots.py

Startet windows/serve.ps1 auf Port 4392, stellt die Uhr fest auf Mittwoch,
18.11.2026, 10:15 (Europe/Berlin) und lädt einen erfundenen, neutralen
Datenstand: zwei Wochen erledigte Aufgaben mit Timer-Buchungen (damit das
Wochen-Wetter lernen kann), die laufende Woche mit Liegengebliebenem und
einem laufenden Fokus-Timer, festen Terminen (Mittagsgebet, Kinder
abholen), zwei Aufgaben mit Frist und einigen geparkten Ideen. Keine
persönlichen Daten.

Der Server läuft mit eingeschaltetem gemeinsamem Speicher in einem
temporären Ordner, die echte Datei unter %LOCALAPPDATA% bleibt unberührt.

Ergebnis: docs/user/assets/screenshots/*.png

**Funktionen & Testfälle:** `ms()`, `iso_utc()`, `demo_state()`, `open_page()`, `optimize_png()`, `main()`

## `tests/test_availability.py`

Verfügbarkeits-Layer: Kalender-Profile (Wochentags-Rahmen) & Abwesenheiten.

Testet normalizeAvailabilityProfile, resolveDayAvailability sowie das
Speichern/Laden über localStorage (saveAvailabilityProfile / loadAvailabilityProfile).

**Funktionen & Testfälle:** `_boot()`, `test_normalize_availability_profile()`, `test_resolve_day_availability_default_weekday_and_absence()`, `test_save_and_load_availability_profile_round_trip()`

## `tests/test_bow_wave.py`

Tests for the Multi-Week Bow-Wave Simulator & Wave-Breakers (`js/bow-wave.js`).

Verifies deterministic 21-day forward-overflow simulation, Day-1 fallback without
learned capacity, wave-breaker selection (never suggesting fixed appointments or
recurring series), deadline ripple safety, and UI 1-click pull-forward with undo.

**Funktionen & Testfälle:** `test_bow_wave_simulation_and_wave_breakers()`, `test_bow_wave_ui_pull_forward_and_undo()`

## `tests/test_calendar.py`

Kalender und zeitliche Bindung: feste Termine (Uhrzeit + Dauer) und
flexible Aufgaben, Priorität strikt getrennt von der Zeit.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).

**Funktionen & Testfälle:** `week()`, `test_layout_lanes_and_conflicts()`, `test_month_grid_starts_monday_and_has_six_weeks()`, `test_time_is_validated_and_kept()`, `test_order_fixed_by_time_flexible_by_priority()`, `test_priority_change_never_moves_a_fixed_time()`, `test_fixed_and_flexible_look_different()`, `test_dialog_sets_fixed_time_and_back_to_flexible()`, `test_recurring_karate_with_time()`, `test_single_occurrence_gets_other_time()`, `test_quick_entry_reads_time()`, `test_calendar_week_places_fixed_and_lists_flexible()`, `test_overdue_single_task_is_marked()`, `test_calendar_navigation_and_modes()`, `test_month_folds_daily_series()`, `test_click_empty_slot_plans_fixed_task()`, `test_schedule_by_drop_helpers()`, `test_drag_events_reach_the_calendar()`, `test_calendar_renders_without_errors()`

## `tests/test_cancel.py`

Stornieren: Anzeige, Planung, Fokus und Zeit bleiben getrennt.

**Funktionen & Testfälle:** `test_cancel_reactivate()`, `test_planners_use_open_status()`

## `tests/test_categories.py`

Kategorien: die neuen Lebensbereiche (Reisen, Glaube, Behörden) sind
überall auswählbar und sichtbar, alte Daten bleiben unverändert.

**Funktionen & Testfälle:** `test_new_categories_are_selectable()`, `test_every_category_has_an_icon()`, `test_new_category_survives_save_and_reload()`, `test_unknown_category_still_falls_back()`, `test_quick_entry_knows_new_categories()`, `test_new_categories_in_statistics()`

## `tests/test_category_search.py`

Kategorien und Kategoriensuche.

Die Kategorieliste entspricht der verbindlichen Zielkonfiguration. Die Suche
findet Kategorien über ihre sichtbare Bezeichnung und ihren Schlüssel:
"#Gebe" findet "Glaube & Gebet", für alle Kategorien nach derselben Regel.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).

**Funktionen & Testfälle:** `match()`, `scenario()`, `results()`, `test_categories_match_the_target_configuration()`, `test_existing_tasks_keep_their_categories()`, `test_category_matching_by_label_and_key()`, `test_hash_gebe_filters_to_glaube_und_gebet()`, `test_category_and_words_combine()`, `test_other_categories_by_label()`, `test_choosing_a_category_chip_makes_the_filter_exact()`, `test_week_search_understands_categories_too()`, `test_idea_search_understands_categories()`, `test_quick_entry_accepts_category_labels()`

## `tests/test_changelog_day.py`

CHANGELOG nach Version und Übernahmetag (scripts/changelog-day.mjs).

Jeder Tag mit Übernahmen in develop erhöht X.Y.Z auf X.Y.(Z+1); Einträge
verweisen auf Commits, nicht auf Branches. Die Tests arbeiten auf Kopien
und fassen CHANGELOG.md und package.json des Repositorys nicht an.

**Funktionen & Testfälle:** `run()`, `test_a_day_raises_the_last_number_and_becomes_a_section()`, `test_every_commit_reference_gets_a_link()`, `test_next_day_continues_counting()`, `test_empty_unreleased_changes_nothing()`, `test_minor_is_a_deliberate_step()`, `test_repository_changelog_is_consistent()`

## `tests/test_completion_time.py`

Fix 1: Aufgabenabschluss erfordert vorherige Zeiterfassung ohne Doppelbuchung.

**Funktionen & Testfälle:** `test_complete_without_timer_requires_time_and_stays_open_on_cancel()`, `test_complete_considers_existing_time_and_prevents_double_booking()`, `test_complete_with_running_timer_only_books_once_and_preserves_timer_on_cancel()`, `test_undo_completion_removes_newly_created_completion_session()`, `test_complete_from_task_dialog_and_day_limit_validation()`

## `tests/test_datetime.py`

Datums- und Zeitlogik aus app.js, direkt im Browser ausgewertet (Europe/Berlin).

**Funktionen & Testfälle:** `app()`, `test_iso_week()`, `test_start_of_week()`, `test_add_days_over_dst()`, `test_week_days_over_dst_are_seven_distinct()`, `test_days_between_over_dst()`, `test_is_iso_date()`, `test_week_range_across_year()`, `test_format_duration()`

## `tests/test_day_band.py`

Tagesband mit Passform-Echo: reine Segmentberechnung (window.buildDayBand)
und optionale DOM-Prüfung auf Passform-Echo in der Tagesansicht.

**Funktionen & Testfälle:** `_wait_for_day_band()`, `test_day_band_segments_order_width_and_now_pct()`, `test_day_band_now_pct_clamped_and_null()`, `test_day_band_fitting_tasks_and_best_fit()`, `test_day_band_passform_echo_toggle_if_wired()`

## `tests/test_day_transition.py`

Automatischer Tageswechsel: die offene App springt nach Mitternacht selbst
auf den neuen Tag – ohne Reload, ohne Sekunden-Polling, über Zeitzonen und
Sommer-/Winterzeit hinweg.

Die Zeit wird mit Playwrights Fake-Clock gesteuert: `run_for` lässt Timer
regulär ablaufen, `set_system_time` springt wie ein Rechner, der aus dem
Ruhezustand kommt oder ein eingefrorener Hintergrund-Tab.

**Funktionen & Testfälle:** `local()`, `boot()`, `day_header()`, `test_17_to_18_november_without_reload()`, `test_change_happens_at_midnight_not_before()`, `test_week_view_rolls_into_new_week()`, `test_review_and_metrics_follow_new_week()`, `test_deliberately_chosen_day_is_kept()`, `test_inactive_tab_catches_up_on_return()`, `test_focus_and_pageshow_also_check()`, `test_capped_recheck_catches_missed_timeout()`, `test_local_midnight_in_other_time_zones()`, `test_ms_until_next_day_respects_dst()`, `test_transition_on_dst_nights()`, `test_long_dst_day_does_not_switch_early()`, `test_running_timer_continues_over_midnight()`, `test_open_dialog_and_draft_survive_midnight()`, `test_no_rerender_without_day_change()`, `test_no_network_requests_on_day_change()`, `test_storage_unchanged_by_day_change()`, `test_follow_anchor_rules()`

## `tests/test_day_week_search.py`

Suchfeld in Tages- und Wochenansicht: Beide Fokus-Panels haben dasselbe
Suchfeld. Der Suchbegriff bleibt beim Wechsel zwischen Tag und Woche stehen,
die Treffer beziehen sich auf den angezeigten Tag bzw. die angezeigte Woche.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).

**Funktionen & Testfälle:** `week()`, `hits()`, `test_search_field_is_visible_in_day_and_week()`, `test_day_search_covers_the_shown_day_week_search_the_week()`, `test_query_survives_switching_between_day_and_week()`, `test_clear_button_and_escape_clear_both_fields()`, `test_slash_focuses_the_visible_field()`, `test_pick_in_day_panel_sets_focus()`, `test_no_hit_on_the_day_offers_the_whole_week()`, `test_search_is_read_only()`

## `tests/test_deadline.py`

Fristen mit Kipppunkt: Eine Aufgabe kann optional eine Frist haben.
woche. rechnet rückwärts aus, an welchem Tag ein Start spätestens noch reicht
– mit der Zeit, die ein Tag wirklich hat (Lücken zwischen festen Terminen,
gedeckelt durch die gelernte Kapazität, minus schon geplanter Arbeit).

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).

**Funktionen & Testfälle:** `work_series()`, `plan()`, `test_two_deadlines_share_the_same_time()`, `test_not_enough_time_passed_and_far_deadlines()`, `test_usable_time_is_capped_by_capacity()`, `test_series_and_done_tasks_have_no_deadline()`, `test_normalize_keeps_deadline_only_on_single_tasks()`, `test_export_import_keeps_the_deadline()`, `test_dialog_sets_deadline_and_explains_the_tipping_point()`, `test_deadline_before_the_day_is_rejected()`, `test_series_dialog_has_no_deadline_field()`, `test_quick_entry_reads_bis_before_day_words()`, `test_day_view_shows_tipping_points_and_starts_today()`, `test_tipping_point_moves_at_midnight()`, `test_weichenstellung_never_suggests_after_the_deadline()`, `test_passed_deadline_is_named_in_the_weichenstellung()`, `test_forecast_is_unchanged_by_deadlines()`, `test_render_cost_stays_small()`

## `tests/test_design.py`

Wochenblatt-Redesign: Designsystem, Dark Mode, Lesbarkeit und Bedienung.

Prüft Eigenschaften, die das neue Designsystem garantiert: Theme-Wahl,
Mindestschriftgröße, Tastaturbedienung der Tagesansicht und Kürzel.

**Funktionen & Testfälle:** `state()`, `test_no_text_below_minimum_size()`, `test_theme_choice_persists_and_follows_system()`, `test_system_dark_mode_switches_tokens()`, `test_number_keys_switch_views_and_hints_follow()`, `test_arrow_keys_shift_week_in_week_view()`, `test_day_task_card_opens_editor_by_click_and_keyboard()`, `test_day_play_button_starts_and_stops_timer()`, `test_undo_toast_exposes_its_duration()`, `test_overtime_marks_focus_panel()`, `test_review_panels_use_h2_below_h1()`, `test_dialog_primary_button_keeps_its_label_on_phone()`

## `tests/test_dialog_concurrency.py`

Veraltete Aufgabendialoge (Priorität 1, Datenintegrität).

Zwei Seiten im selben Browserkontext teilen sich den localStorage wie zwei
Tabs. Tab A hat den Aufgabendialog offen, Tab B ändert oder löscht dieselbe
Aufgabe. Der Dialog darf danach nie blind überschreiben und eine gelöschte
Aufgabe nie von selbst wieder anlegen.

**Funktionen & Testfälle:** `tabs()`, `change_in()`, `delete_in()`, `saved_task()`, `open_dialog()`, `test_change_in_other_tab_is_kept_when_dialog_saves_other_field()`, `test_open_dialog_shows_notice_when_task_changes_elsewhere()`, `test_deleted_in_other_tab_is_not_recreated()`, `test_delete_while_saving_in_other_tab_never_resurrects()`, `test_explicit_restore_brings_task_back_with_bookings()`, `test_both_tabs_edit_different_fields_in_dialogs()`, `test_same_field_in_both_tabs_asks_and_takes_the_choice()`, `test_same_field_choice_mine_wins()`, `test_reload_current_version_after_conflict()`, `test_delete_button_on_task_deleted_elsewhere_explains()`, `test_undo_of_done_works_by_id_after_sync()`, `test_unrelated_dialog_is_unaffected()`

## `tests/test_dialog_shortcut.py`

Fenster und Dialoge per Tastatur schließen: Esc wie bisher, dazu Alt+Q.

Strg+Q wird bewusst nicht verwendet (Firefox unter Linux beendet damit den
ganzen Browser, macOS beendet Programme mit Cmd+Q, Firefox unter Windows mit
Strg+Umschalt+Q). Ungespeicherte Eingaben werden nie still verworfen.

**Funktionen & Testfälle:** `app()`, `is_open()`, `test_alt_q_closes_an_unchanged_task_dialog()`, `test_alt_q_with_unsaved_changes_asks_first()`, `test_discard_button_closes_without_saving()`, `test_escape_still_closes_and_also_guards()`, `test_alt_q_closes_the_idea_dialog_with_guard()`, `test_alt_q_closes_the_import_preview_without_importing()`, `test_alt_q_closes_the_data_menu()`, `test_shortcut_does_nothing_else_without_a_dialog()`, `test_altgr_q_types_at_sign_and_does_not_close()`, `test_shortcut_is_documented()`, `test_quick_reopen_after_escape_keeps_the_new_dialog()`

## `tests/test_flows.py`

Abläufe in der laufenden App (Playwright, Edge).

xfail(strict=True) = belegter Befund. Die Nummern verweisen auf den Bericht
tests/BERICHT.md.

**Funktionen & Testfälle:** `week_state()`, `on_day()`, `at()`, `test_first_start_shows_a_view()`, `test_day_add_button_opens_dialog()`, `test_day_navigation_buttons()`, `test_day_strip_selects_day()`, `test_day_check_marks_done()`, `test_task_card_dialog_can_mark_task_done()`, `test_task_duration_presets_and_custom_minutes()`, `test_recurring_task_stays_compact_and_tracks_each_day_separately()`, `test_day_reopen()`, `test_day_clone()`, `test_day_tasks_are_grouped_by_status()`, `test_day_focus_toggle()`, `test_review_reopen()`, `test_board_clone_button_opens_copy_dialog()`, `test_dialog_duplicate_button()`, `test_clone_function_itself_works()`, `test_clone_can_target_next_week()`, `test_undo_toast_is_clickable()`, `test_undo_logic_works_when_triggered()`, `test_board_check_on_done_card_reopens()`, `test_board_clone_button_keyboard()`, `test_reopen_button_keyboard()`, `test_undo_toast_keyboard()`, `test_native_drag_and_drop_moves_task()`, `test_drag_and_drop_event_flow_moves_task()`, `test_timer_survives_reload()`, `test_timer_over_midnight_is_split_by_day()`, `test_moving_task_while_timer_runs_keeps_timer_and_books_day_worked()`, `test_session_is_dated_on_the_day_worked()`, `test_day_view_follows_midnight()`, `test_arrow_key_in_day_view_moves_one_day()`, `test_second_tab_receives_changes()`, `test_edit_after_delete_in_other_tab()`, `test_blocked_storage_warns()`, `test_delete_offers_undo()`, `test_no_horizontal_scroll_on_phone()`

## `tests/test_focus_day_selector.py`

Auswahlfeld des Fokus auch in der Tagesansicht.

Dieselbe Auswahl wie in der Wochenansicht, aber nur mit Aufgaben des
angezeigten Kalendertages. Es gelten die Fokusregeln: erledigte Aufgaben
fehlen, Serien erscheinen als konkreter Termin, an anderen Tagen als heute
stehen die Aufgaben da, lassen sich aber nicht wählen (Fokus nur heute).

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).

**Funktionen & Testfälle:** `week()`, `day_options()`, `values()`, `test_day_view_has_the_focus_select_with_todays_tasks_only()`, `test_picking_in_the_day_select_sets_the_focus()`, `test_changing_the_day_updates_the_select()`, `test_past_day_lists_its_leftovers_locked()`, `test_running_timer_from_another_day_is_shown_as_its_own_group()`, `test_week_select_still_behaves_as_before()`

## `tests/test_focus_resonance.py`

Tests for js/focus-resonance.js (Chronotype / Energy & Focus Resonance).

**Funktionen & Testfälle:** `_boot_resonance()`, `test_minimum_sample_guard()`, `test_qualifying_morning_window_and_gap_matching()`

## `tests/test_focus_search.py`

Suche im Fokusmodus (Wochenansicht): filtert sofort beim Tippen, ändert
keine Aufgabe, lässt sich zurücksetzen und hat einen Leerzustand. Als Fokus
wählbar sind nur Treffer von heute; die übrigen öffnen die Details.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).

**Funktionen & Testfälle:** `week()`, `results()`, `test_filters_while_typing_by_title_category_notes_day()`, `test_search_never_changes_tasks()`, `test_empty_state_and_reset()`, `test_escape_and_clear_button()`, `test_pick_by_enter_selects_focus_task()`, `test_arrow_keys_and_click()`, `test_slash_shortcut_and_disabled_while_timer_runs()`, `test_search_stays_fast_with_many_tasks()`

## `tests/test_focus_today.py`

Fokusmodus nur für heute: Auswählen und Starten geht ausschließlich mit
Aufgaben, die für den heutigen Kalendertag geplant sind. Zukünftige und
liegen gebliebene Aufgaben sind über keinen Weg startbar (Auswahl, Suche,
Lückenlotse, Play-Knopf, direkte Aufrufe). Serientermine von heute und auf
heute verschobene Termine zählen, ein laufender Timer von gestern läuft weiter.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).

**Funktionen & Testfälle:** `week()`, `options()`, `timer_task()`, `test_week_select_offers_only_today()`, `test_future_and_overdue_tasks_cannot_start()`, `test_stored_future_focus_is_ignored_and_never_started()`, `test_rendering_and_browsing_never_change_the_stored_focus()`, `test_day_view_of_another_day_keeps_today_focus_and_hides_play()`, `test_series_occurrence_today_and_moved_occurrence_are_focusable()`, `test_search_finds_future_tasks_but_cannot_pick_them()`, `test_search_lists_today_first()`, `test_plan_for_today_action_makes_a_future_task_focusable()`, `test_guard_runs_before_a_running_timer_is_stopped()`, `test_timer_from_yesterday_keeps_running_after_midnight()`, `test_gap_pilot_pick_is_guarded()`, `test_two_tabs_on_different_weeks_do_not_write_back_and_forth()`

## `tests/test_gap_pilot.py`

Lückenlotse: echte freie Lücken zwischen festen Terminen und welche
flexiblen Aufgaben realistisch in die nächste passen.

Heute ist Mittwoch, 18.11.2026 (Europe/Berlin); die Uhrzeit variiert.

**Funktionen & Testfälle:** `at()`, `day_state()`, `test_gaps_between_blocks_frame_and_now()`, `test_suggestions_rank_priority_wanderers_and_fit()`, `test_personal_time_factor_is_used()`, `test_balance_reports_overbooking_and_unfit()`, `test_next_gap_and_suggestions_in_day_view()`, `test_short_gap_explains_instead_of_suggesting()`, `test_gap_too_small_for_everything()`, `test_overbooked_day_is_said_quietly()`, `test_picking_selects_focus_without_starting_timer()`, `test_running_timer_blocks_time_and_is_not_suggested()`, `test_future_day_shows_free_total_past_day_hidden()`, `test_day_frame_can_be_changed()`, `test_skipped_prayer_frees_its_slot()`, `test_nothing_is_changed_by_the_pilot()`

## `tests/test_goal_dashboard.py`

Zielcockpit, Zielatlas und Ideenatlas: Modell, Oberfläche und Datenverträge.

Geprüft wird mit Zielen unterschiedlicher Größe (0, 1, 30, 150 und 600
Aufgaben). Historische Aussagen dürfen ausschließlich aus vorhandenen Feldern
stammen; fehlende Zeitpunkte erscheinen als Datenlücke, nie als erfundenes
Ereignis.

**Funktionen & Testfälle:** `day()`, `goal_tasks()`, `goal()`, `model()`, `test_progress_counts_and_curves_for_different_goal_sizes()`, `test_history_uses_only_real_timestamps()`, `test_changed_event_comes_from_revision_stamps()`, `test_dependency_graph_layers_cycles_and_normalization()`, `test_large_goal_model_stays_fast()`, `test_cockpit_opens_from_goal_and_edits_dependencies_with_undo()`, `test_cockpit_for_idea_and_task_dialog_on_top()`, `test_goal_atlas_scales_to_many_goals()`, `test_atlas_narrow_screen_switches_between_index_and_detail()`, `test_selected_text_stays_readable()`, `test_dependencies_survive_merge_and_older_clients()`, `test_pre_commit_hook_is_lf_and_executable()`, `test_cancelled_prerequisite_releases_successor()`

## `tests/test_goal_runway.py`

Tests für Feature-Discovery-Gewinner Runde 5: Ziel-Flugbahn & Sehendes Vorrats-Einplanen.

**Funktionen & Testfälle:** `_day_plus()`, `test_goal_runway_pure_metrics_and_edf_competition()`, `test_goal_runway_ui_quick_schedule_undo_and_dialog_preview()`, `test_week_pool_dialog_and_import_preserves_unscheduled_tasks()`

## `tests/test_goals.py`

Tests for the Goals system (`Idee -> Ziel -> Aufgaben`).

Covers data normalization, idempotent conversion, progress calculation,
task linking, status filtering, safe goal deletion, export/import,
multi-tab sync merge, and UI flows across desktop and mobile.

**Funktionen & Testfälle:** `test_goals_domain_and_normalization()`, `test_goals_sync_merge_and_deletion_preserves_tasks()`, `test_goals_ui_flow_convert_link_progress_and_delete()`, `test_goal_hierarchy_domain_migration_and_sync()`, `test_goal_hierarchy_ui_nest_detach_and_delete()`

## `tests/test_icons.py`

Lokale Symbole, sichere Schlüssel und einmalige Vererbung.

**Funktionen & Testfälle:** `test_catalog()`, `test_icon_copy_and_normalization()`, `test_picker()`, `test_idea_goal_task_copy()`

## `tests/test_ics_bridge.py`

Tests for the read-only RFC 5545 ICS parser & blocker storage (`js/ics-bridge.js`).

**Funktionen & Testfälle:** `test_ics_parsing_and_day_expansion()`, `test_ics_storage_round_trip()`

## `tests/test_ideas.py`

Ideen-Inbox: Gedanken ohne Datum, Dauer und Priorität festhalten, getrennt
von Aufgaben, durchsuchbar, archivierbar und bewusst in Aufgaben umwandelbar.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).

**Funktionen & Testfälle:** `ideas_state()`, `idea_rows()`, `test_capture_needs_only_a_title()`, `test_key_i_parks_an_idea_from_any_view()`, `test_idea_age_is_shown_relative()`, `test_key_i_is_ignored_while_typing_and_with_modifiers()`, `test_ideas_never_count_as_tasks()`, `test_search_filters_title_notes_and_category()`, `test_archive_restore_and_delete_with_undo()`, `test_row_click_opens_the_idea_for_editing()`, `test_convert_keeps_content_and_archives_only_after_saving()`, `test_older_data_without_ideas_and_bad_entries()`, `test_export_and_import_carry_ideas()`, `test_key_5_opens_ideas_and_view_is_remembered()`, `test_ideas_survive_a_storage_event_from_another_tab()`

## `tests/test_insights.py`

Wochen-Wetter: persönlicher Zeitfaktor, Kapazität und Prognose.

Die reinen Funktionen aus insights.js werden über die window-Hooks im
Browser aufgerufen; die Oberfläche wird mit fester Uhrzeit geprüft.

**Funktionen & Testfälle:** `at()`, `history()`, `week_days()`, `test_calibration_ignores_untimed_and_needs_minimum()`, `test_calibration_counts_series_and_clamps_outliers()`, `test_daily_capacity_uses_good_days_before_today()`, `test_forecast_is_deterministic_and_flags_overbooked_day()`, `test_forecast_states_without_data()`, `test_forecast_panel_learns_first()`, `test_forecast_panel_shows_weather_and_overbooked_day()`, `test_forecast_turns_stormy_when_week_is_overloaded()`, `test_estimate_hint_in_task_dialog()`, `test_estimate_hint_hidden_without_history()`, `test_carry_over_leftovers_with_undo()`, `test_leftovers_only_offered_in_current_week()`

## `tests/test_leporello.py`

Tests for Wochen-Leporello (`js/leporello.js` and week board UI integration).

**Funktionen & Testfälle:** `test_leporello_pure_module()`, `test_fold_column_persists_locally_and_keeps_shared_state_clean()`, `test_keyboard_shortcut_f_and_shift_f_with_input_guard()`, `test_drag_onto_folded_column_shows_impact_and_moves_task()`, `test_semantic_zoom_note_stepper_undo_and_quick_focus()`, `test_forecast_jump_unfolds_target_day()`, `test_mobile_folded_board_has_no_overflow()`

## `tests/test_optional_scheduling.py`

Tests für Fix 2: Optionale Aufgabenplanung innerhalb von Zielen und Ideen.

**Funktionen & Testfälle:** `_base_state()`, `test_unscheduled_goal_task_lifecycle_and_isolation()`, `test_unscheduled_idea_task_create_schedule_later_and_convert_to_goal()`, `test_normalize_rejects_unscheduled_task_without_goal_or_idea()`

## `tests/test_overdue_details.py`

Liegen gebliebene Aufgaben lassen sich öffnen, bearbeiten und neu planen –
die Detailansicht ist dieselbe wie für jede andere Aufgabe.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).

**Funktionen & Testfälle:** `scenario()`, `test_overdue_row_opens_full_dialog()`, `test_overdue_task_can_be_edited_and_rescheduled()`, `test_overdue_task_status_change_from_dialog()`, `test_overdue_open_is_keyboard_reachable()`, `test_done_items_in_day_view_open_details()`, `test_whole_triage_row_opens_details()`, `test_triage_buttons_keep_their_own_action()`, `test_open_button_describes_the_row()`, `test_gap_between_decision_buttons_does_not_open()`, `test_text_selection_elsewhere_does_not_block_row_click()`

## `tests/test_phone_and_notes.py`

Handyzugriff und Darstellung mit getrennten Browserprofilen und Testdaten.

**Funktionen & Testfälle:** `test_notes_and_priorities()`, `test_linked_series()`, `test_next_linked_occurrence_respects_exceptions()`, `test_phone_editor()`

## `tests/test_plan_impact.py`

Sehendes Umplanen & Echtzeit-Auswirkungs-Kompass (js/plan-impact.js).

Prüft Rechenkern (Kollisionen, Lücken-Passung, Kapazität, Frist-Dominoeffekt,
Alternativtag), Bedienung (Taste M, Verschieben-Dialog, Aufgabendialog-Vorschau,
klickbares Wochen-Wetter, Weichenstellung-Konflikte, Tagesrahmen-Refresh),
Mehr-Tab-Synchronisierung, Mitternachtswechsel und Performance.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).

**Funktionen & Testfälle:** `work_series()`, `test_detects_fixed_time_conflict_against_single_and_series()`, `test_detects_deadline_domino_ripple_and_suggests_safe_alternative()`, `test_detects_past_deadline_and_split_only_gap_fit()`, `test_zero_schema_change_on_state_and_export()`, `test_keyboard_m_opens_move_dialog_moves_and_undoes()`, `test_move_dialog_conflict_and_best_alternative_button()`, `test_move_dialog_closes_with_alt_q_and_moves_single_occurrence()`, `test_task_dialog_shows_live_conflict_and_switches_to_alternative()`, `test_week_board_gauges_and_clickable_forecast_days()`, `test_triage_warns_about_fixed_conflict_on_suggested_day()`, `test_changing_day_frame_refreshes_deadlines()`, `test_two_tabs_refresh_open_move_dialog_on_remote_conflict()`, `test_midnight_transition_refreshes_open_move_dialog()`, `test_plan_impact_performance_large_dataset()`

## `tests/test_planning_assistants.py`

Tests für Wochenfahrplan, Tagesdrehbuch und Wiedereinstiegs-Zettel.

**Funktionen & Testfälle:** `test_resume_note_normalization_sync_and_ui()`, `test_day_script_domain_and_gap_pilot_ui()`, `test_week_plan_domain_and_dialog_ui()`

## `tests/test_quick_entry.py`

Schnellzeile: eine Zeile wird zur Aufgabe.

Parser-Tabelle (reine Funktion über window-Hooks), lernende Kategorie und
Bedienung im Browser. Uhr: Mittwoch, 11.11.2026, 10:00 (Europe/Berlin).

**Funktionen & Testfälle:** `at()`, `parse()`, `test_parser_table()`, `test_conflicts_and_invalid_input()`, `test_weekday_from_a_sunday_and_base_day()`, `test_category_learns_from_own_titles_with_a_threshold()`, `test_enter_plans_task_and_keeps_focus()`, `test_day_view_uses_the_selected_day()`, `test_category_chip_can_be_changed_before_saving()`, `test_ctrl_enter_opens_prefilled_dialog()`, `test_escape_clears_and_empty_title_is_not_saved()`, `test_task_outside_shown_week_offers_to_show_it()`, `test_n_still_opens_the_full_dialog()`, `test_quick_entry_fits_a_small_phone()`

## `tests/test_recurring.py`

Wiederkehrende Aufgaben: eine Regel (Serie), daraus abgeleitete Termine,
Ausnahmen pro Termin (überspringen, verschieben, einzeln ändern) und
Änderungen an der Serie, die erledigte Termine nicht umschreiben.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).

**Funktionen & Testfälle:** `karate()`, `keys()`, `board_ids()`, `test_rule_expansion()`, `test_daylight_saving_switch_has_no_gaps_or_doubles()`, `test_invalid_rules_are_repaired_or_dropped()`, `test_create_karate_monday_and_friday()`, `test_no_duplicates_on_rerender_and_reload()`, `test_edit_only_one_occurrence()`, `test_move_one_occurrence_keeps_id_and_bookings()`, `test_skip_occurrence_with_undo_and_persistence()`, `test_series_edit_does_not_rewrite_completed_occurrence()`, `test_change_rule_keeps_history()`, `test_end_series_from_occurrence()`, `test_series_cannot_silently_become_single_task()`, `test_legacy_daily_window_series_still_works()`, `test_import_accepts_weekly_series_with_bookings()`, `test_occurrences_show_in_review_statistics()`

## `tests/test_release_check.py`

Hinweis auf neue Versionen: In der App (Desktop ohne Updater, Android) fragt
woche. die neueste GitHub-Version ab und bietet bei Bedarf einen Link zur
Release-Seite an. Im Browser und offline passiert nichts.

**Funktionen & Testfälle:** `context()`, `route_release()`, `test_version_compare()`, `test_app_shows_notice_and_opens_release_page()`, `test_no_notice_when_up_to_date()`, `test_browser_without_app_does_not_ask_github()`, `test_android_downloads_apk_directly()`, `test_apk_from_foreign_host_is_ignored()`

## `tests/test_rhythm_memory.py`

Wiederkehr-Gedächtnis (js/rhythm-memory.js): Dinge, die regelmäßig wieder-
kehren, aber nie als Serie angelegt wurden, werden aus erledigten Aufgaben
erkannt und rechtzeitig wieder vorgeschlagen.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).

**Funktionen & Testfälle:** `haircuts()`, `suggest()`, `rhythm_state()`, `test_title_tokens_fold_umlauts_and_drop_noise()`, `test_steady_rhythm_is_suggested_when_due()`, `test_rhythm_waits_until_its_window_opens()`, `test_long_overdue_rhythm_goes_quiet()`, `test_irregular_history_is_not_a_rhythm()`, `test_open_task_or_series_keeps_it_quiet()`, `test_one_word_titles_need_the_same_category()`, `test_echo_of_last_year_only_for_life_admin()`, `test_dismissals_are_respected()`, `test_one_year_of_data_stays_fast_and_bounded()`, `test_week_band_offers_to_plan_it()`, `test_plan_can_be_undone()`, `test_series_is_created_from_the_rhythm()`, `test_later_and_never_stay_on_this_device()`, `test_never_can_be_undone()`, `test_day_view_shows_one_line_that_leads_to_the_week()`, `test_titles_are_escaped()`, `test_other_weeks_do_not_show_the_band()`

## `tests/test_schema_registry.py`

Tests für die zentrale Schema-Registry & Vorwärtskompatibilität.

**Funktionen & Testfälle:** `test_schema_registry_completeness_and_forward_compat()`

## `tests/test_server.py`

serve.ps1: Routen, Pfadprüfung, Shutdown-Schutz, Header, Port-Ausweichen.

xfail(strict=True) = belegter Befund, siehe tests/BERICHT.md.

**Funktionen & Testfälle:** `raw_request()`, `get()`, `test_health()`, `test_path_traversal_blocked()`, `test_shutdown_requires_post_and_header()`, `test_preflight_is_rejected()`, `test_foreign_page_cannot_shut_down()`, `test_security_headers()`, `test_foreign_host_header_rejected()`, `test_internal_files_not_served()`, `test_browser_modules_are_served()`, `test_old_module_paths_are_gone()`, `test_every_module_in_js_is_whitelisted()`, `test_shutdown_accepts_same_origin()`, `test_stalled_client_does_not_block()`, `_start_on_blocked_port()`, `test_port_fallback_changes_origin()`, `test_app_warns_on_unexpected_port()`

## `tests/test_server_restart.py`

Veralteter lokaler Server: start.bat/serve.ps1 ersetzt einen Server aus einem
älteren serve.ps1, beenden.ps1 beendet wirklich, und die Seite sagt es, wenn
die App nicht starten kann.

Hintergrund: Ein per Autostart laufender Server behält die Datei-Whitelist
seines serve.ps1. Kommt mit einem Update ein neues Modul unter js/ hinzu,
antwortet er dafür 404 und die App startet nicht (nur statische Platzhalter).

**Funktionen & Testfälle:** `free_port()`, `server_env()`, `run_serve()`, `health()`, `build_of()`, `old_copy_of_serve()`, `test_health_reports_the_build_of_serve_ps1()`, `test_server_starts_under_foreign_psmodulepath()`, `test_outdated_server_is_replaced_on_start()`, `test_current_server_is_reused()`, `test_beenden_stops_the_server()`, `test_missing_module_shows_a_start_hint()`, `test_normal_start_shows_no_hint()`

## `tests/test_shared_state.py`

Gemeinsamer lokaler Datenspeicher (Stufe 2): GET/PUT /api/state in serve.ps1.

Jeder Test startet einen eigenen Server mit eigenem Datenordner (tmp_path),
die echte Datei unter %LOCALAPPDATA% wird nie berührt. Die Mehrbrowser-Tests
nutzen zwei verschiedene installierte Browser (Edge und Chrome) mit
getrennten Profilen, also getrenntem localStorage.

**Funktionen & Testfälle:** `free_port()`, `shared_server()`, `request()`, `doc()`, `test_empty_state_has_etag_and_null_body()`, `test_put_creates_file_and_get_returns_it()`, `test_stale_if_match_gets_412_with_current_version()`, `test_write_protection()`, `test_read_needs_the_app_header()`, `test_invalid_documents_are_rejected()`, `test_body_size_is_limited()`, `test_foreign_host_is_rejected()`, `test_backups_are_kept_and_readable()`, `test_api_is_off_when_disabled()`, `two_browsers()`, `boot()`, `server_doc()`, `test_edge_and_chrome_share_one_state()`, `test_concurrent_changes_in_two_browsers_are_merged()`, `test_deletion_in_one_browser_is_not_undone_by_the_other()`, `test_stale_dialog_in_other_browser_does_not_resurrect()`, `test_timer_stays_in_its_browser()`, `test_backup_can_be_restored_from_the_menu()`, `test_app_keeps_working_when_server_file_api_is_missing()`, `test_custom_categories_roundtrip_in_shared_document()`

## `tests/test_state.py`

Persistenz: Laden, Normalisieren, Export/Import, beschädigte Daten.

Tests mit xfail(strict=True) belegen einen Befund aus dem Bericht.
Wird der Fehler behoben, schlägt der Test als XPASS fehl: dann die
Markierung entfernen.

**Funktionen & Testfälle:** `test_export_import_roundtrip_preserves_records()`, `test_open_task_completed_at_after_reload()`, `test_corrupted_storage_is_backed_up()`, `test_corrupted_storage_is_replaced_by_demo_week()`, `test_old_running_timer_is_not_lost()`, `test_import_replaces_all_weeks()`, `test_invalid_import_is_rejected_without_overwriting()`, `test_cancel_import_preview_keeps_all_weeks()`, `test_blocked_storage_does_not_report_import_success()`, `test_weekly_backup_reminder_offers_export()`, `test_weekly_backup_reminder_waits_seven_days()`, `test_xss_in_title_and_notes_is_escaped()`, `_random_value()`, `test_fuzz_normalize_state_never_breaks_rendering()`

## `tests/test_sync_merge.py`

Revisionen und Merge (Stufe 1 der Synchronisierungsanalyse).

Der Rechenkern (sync-merge.js) wird direkt im Browser importiert; die
Mehr-Tab-Fälle laufen mit zwei Seiten im selben Browserkontext, also mit
einem gemeinsamen localStorage wie zwei echte Tabs.

**Funktionen & Testfälle:** `run()`, `rec()`, `test_stamping_marks_only_changed_fields()`, `test_removed_record_leaves_a_tombstone()`, `test_changes_to_different_fields_are_both_kept()`, `test_same_field_on_both_sides_newer_wins_and_is_reported()`, `test_merge_is_symmetric()`, `test_tombstone_beats_stale_record_but_not_explicit_restore()`, `test_change_after_deletion_is_reported_not_resurrected()`, `test_series_occurrences_merge_per_occurrence()`, `test_sessions_of_deleted_task_are_dropped()`, `test_unknown_fields_survive_load_and_save()`, `test_timer_and_focus_are_device_local()`, `two_tabs()`, `test_two_tabs_changing_different_fields_keep_both()`, `test_save_rereads_storage_and_merges_a_write_it_missed()`, `test_two_tabs_settle_without_writing_back_and_forth()`, `test_deleted_in_other_tab_stays_deleted_after_save_here()`, `test_import_can_merge_instead_of_replace()`, `test_import_replace_wins_against_other_tabs()`, `test_cancel_done_reactivation_and_legacy_writeback()`, `test_legacy_icon_writeback_and_clear()`

## `tests/test_system_map.py`

Konsistenz der ICM-System-Map unter map/.

Die Karte ist Dokumentation, kein Laufzeitcode. Diese Tests verhindern, dass
sie still veraltet: Links und Eingabepfade müssen auflösen, der generierte
Index muss aktuell sein und jedes Quellzitat `pfad:zeile` (`Anker`) muss einen
Anker tragen, der in der zitierten Datei noch vorkommt. Verschobene Zeilen sind
nur eine Warnung; ein verschwundener Anker ist ein Fehler. Die Tests schreiben
nichts in das Repository.

**Funktionen & Testfälle:** `_map_cards()`, `_run_tool()`, `test_map_links_and_inputs_resolve()`, `test_generated_index_is_current()`, `test_every_citation_has_an_anchor()`, `test_citation_anchors_still_exist_in_source()`, `test_agent_navigation()`

## `tests/test_task_management_ux.py`

Aufgabenplanung, Kategorien und Titelkopie in der echten Anwendungsoberfläche.

**Funktionen & Testfälle:** `sample()`, `manager()`, `test_parent_task_defaults_to_unscheduled()`, `test_category_create_rename_archive_and_reload()`, `test_copy_titles_includes_all_statuses()`, `test_copy_fallback_and_large_goal_groups()`, `test_category_merge_and_schema_v1_roundtrip()`, `test_planning_cards_keep_labels_inside_at_all_sizes()`, `test_contrast_across_views_and_new_dialogs()`, `test_custom_category_reaches_other_tabs()`, `test_copy_uses_real_browser_clipboard()`, `test_linking_new_draft_defaults_to_unplanned()`, `test_category_import_preserves_assignments_without_changing_live_catalog()`, `test_goal_group_state_survives_refresh_in_same_event_loop()`, `test_copy_titles_follows_filter_and_groups()`, `test_review_completed_task_opens_details()`

## `tests/test_time_tracking.py`

Zeiterfassung unabhängig vom Timer: Buchungen sind die einzige Wahrheit.

Szenarien: manuelle Buchung ohne Timer, Timer, Kombination, Korrektur,
mehrere Buchungen und Tage, Doppelbuchungen, Statistiken, Zeitzonen.
Die Uhr steht auf Mittwoch, 11.11.2026, 10:00 (Europe/Berlin).

**Funktionen & Testfälle:** `at()`, `base_state()`, `on_day()`, `entries()`, `spent()`, `book()`, `open_task()`, `test_manual_booking_without_timer_reaches_every_statistic()`, `test_completed_task_without_time_offers_booking()`, `test_enter_in_booking_field_books_and_keeps_dialog_open()`, `test_timer_and_manual_bookings_add_up()`, `test_work_over_several_days_is_shown_per_day()`, `test_manual_booking_blocked_while_timer_runs_for_task()`, `test_correcting_a_booking_does_not_duplicate_it()`, `test_correcting_a_timer_booking()`, `test_deleting_a_booking_can_be_undone()`, `test_identical_booking_twice_is_rejected()`, `test_invalid_bookings_are_rejected_with_a_reason()`, `test_legacy_spent_becomes_a_booking_without_changing_totals()`, `test_series_bookings_keep_occurrences_in_sync()`, `test_duration_parser_and_day_split()`, `test_timer_booking_respects_berlin_midnight_and_dst()`, `test_live_timer_counts_in_day_statistics()`, `test_manual_time_feeds_the_personal_estimation_factor()`

## `tests/test_triage.py`

Weichenstellung: Liegengebliebenes bekommt in der Tagesansicht eine
Entscheidung (Heute, Vorschlag, Erledigt, Loslassen), Vorschläge verteilen
nach Last und Kapazität, und ein Zähler merkt sich, wie oft eine Aufgabe
schon gewandert ist.

Heute ist in diesen Tests Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).

**Funktionen & Testfälle:** `ms()`, `boot()`, `scenario()`, `rows()`, `click()`, `toast_undo()`, `test_collect_leftovers_filters()`, `test_candidate_days()`, `test_plan_cold_start_balances_by_load()`, `test_plan_with_capacity_prefers_earliest_fitting_day()`, `test_weekend_task_may_go_to_weekend()`, `test_plan_is_deterministic_on_ties()`, `test_apply_deferral_counts_only_from_the_past()`, `test_normalize_deferrals()`, `test_wander_age_days()`, `test_panel_lists_leftovers_only_on_today()`, `test_panel_hidden_without_leftovers()`, `test_today_moves_counts_and_undo_restores()`, `test_suggested_day_button_applies_shown_day()`, `test_done_marks_task_done()`, `test_let_go_removes_task_and_sessions_and_undo_restores()`, `test_distribute_all_with_single_undo()`, `test_distribute_button_hidden_for_single_leftover()`, `test_wanderer_hint_and_badge()`, `test_shrink_opens_editor_on_estimate()`, `test_keyboard_flow_keeps_focus_in_list()`, `test_buttons_have_descriptive_labels()`, `test_unfinished_today_becomes_leftover_after_midnight()`, `test_drag_from_past_counts_but_future_replanning_does_not()`, `test_carry_over_counts_and_undo_restores_counter()`, `test_phone_layout_has_no_horizontal_overflow()`

## `tests/test_triage_collapse.py`

Weichenstellung ein- und ausklappen.

Heute ist Mittwoch, 18.11.2026, 09:30 (Europe/Berlin).

**Funktionen & Testfälle:** `collapsed()`, `test_toggle_folds_and_unfolds_the_triage()`, `test_toggle_works_with_the_keyboard()`, `test_collapsed_state_survives_reload_and_view_switch()`, `test_actions_still_work_after_unfolding()`, `test_new_leftovers_keep_the_chosen_state()`

## `tests/test_validation.py`

Zod checks at load and import boundaries, without touching live data.

**Funktionen & Testfälle:** `test_legacy_and_future_fields()`, `test_invalid_imports()`, `test_load_skips_bad_records()`, `test_import_keeps_icon_and_cancellation()`

