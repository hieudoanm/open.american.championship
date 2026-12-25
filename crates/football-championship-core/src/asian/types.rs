use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AseanTeam {
    pub id: String,
    pub fifa_team_id: String,
    pub name: String,
    pub country_code: String,
    pub confederation: String,
    pub fifa_rank: u32,
    pub previous_rank: u32,
    pub total_points: f64,
    pub rated_matches: u32,
    pub flag_url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TeamRatings {
    pub overall: f64,
    pub attack: f64,
    pub defense: f64,
    pub goalkeeper: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum DecisionType {
    #[serde(rename = "REGULATION")]
    Regulation,
    #[serde(rename = "EXTRA_TIME")]
    ExtraTime,
    #[serde(rename = "PENALTIES")]
    Penalties,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum WinnerSide {
    #[serde(rename = "FIRST")]
    First,
    #[serde(rename = "SECOND")]
    Second,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Scoreline {
    pub first_goals: u16,
    pub second_goals: u16,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_first_goals: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_second_goals: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_first_goals: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_second_goals: Option<u16>,
    pub expected_goals_first: f64,
    pub expected_goals_second: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub winner_side: Option<WinnerSide>,
    pub decided_by: DecisionType,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LeagueMatch {
    pub id: String,
    pub round_number: u32,
    pub match_number: u32,
    pub first_team_id: String,
    pub second_team_id: String,
    pub first_goals: Option<u16>,
    pub second_goals: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_first: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_second: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LeagueRound {
    pub number: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub bye_team_id: Option<String>,
    pub matches: Vec<LeagueMatch>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LeagueTournament {
    pub format: String,
    pub id: String,
    pub name: String,
    pub seed: String,
    pub ranking_snapshot_date: String,
    pub teams: Vec<AseanTeam>,
    pub rounds: Vec<LeagueRound>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TieredLeagueTournament {
    pub format: String,
    pub id: String,
    pub name: String,
    pub seed: String,
    pub ranking_snapshot_date: String,
    pub teams: Vec<AseanTeam>,
    pub tier1: LeagueTournament,
    pub tier2: LeagueTournament,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TopEightTournament {
    pub format: String,
    pub id: String,
    pub name: String,
    pub seed: String,
    pub ranking_snapshot_date: String,
    pub teams: Vec<AseanTeam>,
    pub auto_qualified: Vec<AseanTeam>,
    pub playoff: LeagueTournament,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub playoff_winner_team_id: Option<String>,
    #[serde(rename = "final", skip_serializing_if = "Option::is_none")]
    pub final_: Option<LeagueTournament>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LeagueStanding {
    pub rank: u32,
    pub team_id: String,
    pub team_name: String,
    pub country_code: String,
    pub fifa_rank: u32,
    pub played: u32,
    pub wins: u32,
    pub draws: u32,
    pub losses: u32,
    pub goals_for: u32,
    pub goals_against: u32,
    pub goal_difference: i32,
    pub points: u32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub enum CupRound {
    #[serde(rename = "PRELIMINARY")]
    Preliminary,
    #[serde(rename = "QUARTER_FINALS")]
    QuarterFinals,
    #[serde(rename = "SEMI_FINALS")]
    SemiFinals,
    #[serde(rename = "FINAL")]
    Final,
    #[serde(rename = "WINNERS_FINAL")]
    WinnersFinal,
    #[serde(rename = "LOSERS_ROUND_1")]
    LosersRound1,
    #[serde(rename = "LOSERS_ROUND_2")]
    LosersRound2,
    #[serde(rename = "LOSERS_ROUND_3")]
    LosersRound3,
    #[serde(rename = "LOSERS_FINAL")]
    LosersFinal,
    #[serde(rename = "GRAND_FINAL")]
    GrandFinal,
    #[serde(rename = "BRACKET_RESET")]
    BracketReset,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum CupMatchStatus {
    #[serde(rename = "SCHEDULED")]
    Scheduled,
    #[serde(rename = "COMPLETED")]
    Completed,
    #[serde(rename = "NOT_REQUIRED")]
    NotRequired,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TournamentStatus {
    #[serde(rename = "SCHEDULED")]
    Scheduled,
    #[serde(rename = "IN_PROGRESS")]
    InProgress,
    #[serde(rename = "COMPLETED")]
    Completed,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CupMatch {
    pub id: String,
    pub round: CupRound,
    pub match_number: u32,
    pub label: String,
    pub status: CupMatchStatus,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_first_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_second_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_first_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_second_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_first: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_second: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub winner_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub decided_by: Option<DecisionType>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CupTournament {
    pub format: String,
    pub id: String,
    pub name: String,
    pub seed: String,
    pub ranking_snapshot_date: String,
    pub teams: Vec<AseanTeam>,
    pub matches: BTreeMap<String, CupMatch>,
    pub rounds: BTreeMap<CupRound, Vec<String>>,
    pub status: TournamentStatus,
    pub current_round: CupRound,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LeaguePhaseLeg {
    pub id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_team_id: Option<String>,
    pub first_goals: Option<u16>,
    pub second_goals: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_first_goals: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_second_goals: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_first_goals: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_second_goals: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_first: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_second: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LeaguePhaseTie {
    pub id: String,
    pub label: String,
    pub legs: Vec<LeaguePhaseLeg>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub winner_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub decided_by: Option<DecisionType>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LeaguePhaseCupTournament {
    pub format: String,
    pub id: String,
    pub name: String,
    pub seed: String,
    pub ranking_snapshot_date: String,
    pub teams: Vec<AseanTeam>,
    pub league: LeagueTournament,
    pub ties: Vec<LeaguePhaseTie>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ConferenceLayout {
    #[serde(rename = "EAST_WEST")]
    EastWest,
    #[serde(rename = "EAST_WEST_SOUTH_CENTRAL")]
    EastWestSouthCentral,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub enum ConferenceStage {
    #[serde(rename = "PLAYOFF")]
    Playoff,
    #[serde(rename = "ROUND_OF_16")]
    RoundOf16,
    #[serde(rename = "QUARTER_FINALS")]
    QuarterFinals,
    #[serde(rename = "SEMI_FINALS")]
    SemiFinals,
    #[serde(rename = "CONFERENCE_FINAL")]
    ConferenceFinal,
    #[serde(rename = "CHAMPIONSHIP_SEMI_FINAL")]
    ChampionshipSemiFinal,
    #[serde(rename = "FINAL")]
    Final,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum BracketSlot {
    #[serde(rename = "first")]
    First,
    #[serde(rename = "second")]
    Second,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WinnerTarget {
    pub match_id: String,
    pub slot: BracketSlot,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum DivisionId {
    #[serde(rename = "A")]
    A,
    #[serde(rename = "B")]
    B,
    #[serde(rename = "C")]
    C,
    #[serde(rename = "D")]
    D,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LeagueQualifier {
    pub conference_id: String,
    pub division_id: DivisionId,
    pub position: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConferenceMatch {
    pub id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub conference_id: Option<String>,
    pub stage: ConferenceStage,
    pub match_number: u32,
    pub label: String,
    pub status: CupMatchStatus,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_first_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_second_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_first_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_second_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_first: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_second: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub winner_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub decided_by: Option<DecisionType>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_qualifier: Option<LeagueQualifier>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_qualifier: Option<LeagueQualifier>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub winner_target: Option<WinnerTarget>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DivisionLeague {
    pub id: DivisionId,
    pub label: String,
    pub league: LeagueTournament,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DivisionalConference {
    pub id: String,
    pub label: String,
    pub divisions: Vec<DivisionLeague>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DivisionalTournament {
    pub format: String,
    pub id: String,
    pub name: String,
    pub seed: String,
    pub ranking_snapshot_date: String,
    pub teams: Vec<AseanTeam>,
    pub conferences: Vec<DivisionalConference>,
    pub matches: Vec<ConferenceMatch>,
    pub status: TournamentStatus,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConferenceLeague {
    pub id: String,
    pub label: String,
    pub league: LeagueTournament,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConferenceTournament {
    pub format: String,
    pub layout: ConferenceLayout,
    pub id: String,
    pub name: String,
    pub seed: String,
    pub ranking_snapshot_date: String,
    pub teams: Vec<AseanTeam>,
    pub conferences: Vec<ConferenceLeague>,
    pub matches: Vec<ConferenceMatch>,
    pub status: TournamentStatus,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub enum EastAsiaCupRound {
    #[serde(rename = "QUALIFYING")]
    Qualifying,
    #[serde(rename = "ROUND_OF_16")]
    RoundOf16,
    #[serde(rename = "QUARTER_FINALS")]
    QuarterFinals,
    #[serde(rename = "SEMI_FINALS")]
    SemiFinals,
    #[serde(rename = "FINAL")]
    Final,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EastAsiaCupMatch {
    pub id: String,
    pub round: EastAsiaCupRound,
    pub match_number: u32,
    pub label: String,
    pub status: CupMatchStatus,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_first_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_second_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_first_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_second_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_first: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_second: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub winner_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub decided_by: Option<DecisionType>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EastAsiaCupTournament {
    pub format: String,
    pub id: String,
    pub name: String,
    pub seed: String,
    pub ranking_snapshot_date: String,
    pub teams: Vec<AseanTeam>,
    pub matches: Vec<EastAsiaCupMatch>,
    pub rounds: BTreeMap<EastAsiaCupRound, Vec<String>>,
    pub status: TournamentStatus,
    pub current_round: EastAsiaCupRound,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub enum ConferenceCupRound {
    #[serde(rename = "QUALIFYING")]
    Qualifying,
    #[serde(rename = "ROUND_OF_32")]
    RoundOf32,
    #[serde(rename = "ROUND_OF_16")]
    RoundOf16,
    #[serde(rename = "QUARTER_FINALS")]
    QuarterFinals,
    #[serde(rename = "SEMI_FINALS")]
    SemiFinals,
    #[serde(rename = "FINAL")]
    Final,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConferenceCupMatch {
    pub id: String,
    pub round: ConferenceCupRound,
    pub match_number: u32,
    pub label: String,
    pub status: CupMatchStatus,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub first_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub second_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_first_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_second_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_first_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_second_score: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_first: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub expected_goals_second: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub winner_team_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub decided_by: Option<DecisionType>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConferenceCupTournament {
    pub format: String,
    pub id: String,
    pub name: String,
    pub seed: String,
    pub ranking_snapshot_date: String,
    pub teams: Vec<AseanTeam>,
    pub matches: Vec<ConferenceCupMatch>,
    pub rounds: BTreeMap<ConferenceCupRound, Vec<String>>,
    pub status: TournamentStatus,
    pub current_round: ConferenceCupRound,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}
