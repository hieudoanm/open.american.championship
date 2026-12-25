use crate::fifa::types::{Association, Tournament};
use indexmap::IndexMap;

pub fn export_tournament_json(tournament: &Tournament) -> String {
    serde_json::to_string_pretty(tournament).expect("tournament serializes")
}

fn escape_csv(value: &str) -> String {
    if value.contains('"') || value.contains(',') || value.contains('\n') {
        format!("\"{}\"", value.replace('"', "\"\""))
    } else {
        value.to_string()
    }
}

fn cell(value: Option<String>) -> String {
    escape_csv(value.as_deref().unwrap_or(""))
}

pub fn export_matches_csv(tournament: &Tournament, associations: &[Association]) -> String {
    let names: IndexMap<&str, &str> = associations
        .iter()
        .map(|association| (association.id.as_str(), association.name.as_str()))
        .collect();
    let mut matches = tournament.core.matches.values().collect::<Vec<_>>();
    matches.sort_by(|a, b| {
        a.scheduled_date
            .cmp(&b.scheduled_date)
            .then(a.match_number.cmp(&b.match_number))
    });
    let mut rows = Vec::with_capacity(matches.len() + 1);
    rows.push(
        "id,round,match_number,scheduled_date,home,away,home_score,away_score,penalty_home,penalty_away,winner,status"
            .to_string(),
    );
    for match_ in matches {
        let round = serde_json::to_value(match_.round)
            .ok()
            .and_then(|value| value.as_str().map(|s| s.to_string()))
            .unwrap_or_default();
        let status = serde_json::to_value(match_.status)
            .ok()
            .and_then(|value| value.as_str().map(|s| s.to_string()))
            .unwrap_or_default();
        let fields = [
            cell(Some(match_.id.clone())),
            cell(Some(round)),
            cell(Some(match_.match_number.to_string())),
            cell(Some(match_.scheduled_date.clone())),
            cell(
                match_
                    .home_entry_id
                    .as_ref()
                    .and_then(|id| names.get(id.as_str()).map(|n| n.to_string())),
            ),
            cell(
                match_
                    .away_entry_id
                    .as_ref()
                    .and_then(|id| names.get(id.as_str()).map(|n| n.to_string())),
            ),
            cell(match_.home_score.map(|score| score.to_string())),
            cell(match_.away_score.map(|score| score.to_string())),
            cell(match_.penalty_home_score.map(|score| score.to_string())),
            cell(match_.penalty_away_score.map(|score| score.to_string())),
            cell(
                match_
                    .winner_entry_id
                    .as_ref()
                    .and_then(|id| names.get(id.as_str()).map(|n| n.to_string())),
            ),
            cell(Some(status)),
        ];
        rows.push(fields.join(","));
    }
    rows.join("\n")
}
