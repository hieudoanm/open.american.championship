use football_championship_core::fifa as core;
use football_championship_core::fifa::bracket::*;
use football_championship_core::fifa::types::Round;

#[test]
fn covers_all_128_leaf_slots_across_rounds_without_overlap() {
    let tournament = core::create_tournament(
        core::associations(),
        core::default_configuration(2026, "test-seed"),
    )
    .unwrap();
    for round in KNOCKOUT_ROUNDS {
        let mut ranges = tournament
            .core
            .rounds
            .get(&round)
            .map(|ids| {
                ids.iter()
                    .map(|id| {
                        let match_ = &tournament.core.matches[id];
                        leaf_range_for(round, match_.match_number)
                    })
                    .collect::<Vec<_>>()
            })
            .unwrap_or_default();
        ranges.sort_by_key(|range| range.start);
        for (index, range) in ranges.iter().enumerate() {
            assert_eq!(
                range.start,
                if index == 0 {
                    0
                } else {
                    ranges[index - 1].end + 1
                }
            );
        }
        assert_eq!(ranges.last().unwrap().end, 127);
    }
}

#[test]
fn quarter_windows_partition_the_bracket() {
    assert_eq!(
        quarter_range(Quarter::Index(1)),
        LeafRange { start: 0, end: 31 }
    );
    assert_eq!(
        quarter_range(Quarter::Index(4)),
        LeafRange {
            start: 96,
            end: 127
        }
    );
    assert_eq!(
        quarter_range(Quarter::Full),
        LeafRange { start: 0, end: 127 }
    );
}

#[test]
fn maps_seeds_to_distinct_leaf_positions() {
    let map = seed_to_leaf_index();
    assert_eq!(map.len(), 128);
    let values: std::collections::BTreeSet<_> = map.values().collect();
    assert_eq!(values.len(), 128);
    // Seeds 1 and 2 must land in opposite halves.
    assert_ne!(map[&1] < 64, map[&2] < 64);
    assert_eq!(core::seeded_positions(128).unwrap()[0], 1);
}

#[test]
fn matches_in_window_returns_only_matches_overlapping_the_quarter() {
    let tournament = core::create_tournament(
        core::associations(),
        core::default_configuration(2026, "test-seed"),
    )
    .unwrap();
    let q1 = matches_in_window(
        &tournament,
        Round::ROUND_128,
        quarter_range(Quarter::Index(1)),
    );
    assert_eq!(q1.len(), 16); // 64 R128 matches / 4 quarters
    let final_ = matches_in_window(&tournament, Round::FINAL, quarter_range(Quarter::Index(1)));
    assert_eq!(final_.len(), 1); // the final spans the whole bracket
}
