use std::path::PathBuf;
use std::process::{Command, Output};

fn state_path(name: &str) -> PathBuf {
    std::env::temp_dir().join(format!(
        "football-championship-cli-{name}-{}-{}.json",
        std::process::id(),
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos()
    ))
}

fn run(state: &PathBuf, args: &[&str]) -> Output {
    let output = Command::new(env!("CARGO_BIN_EXE_champions-league"))
        .arg("--state")
        .arg(state)
        .args(args)
        .output()
        .expect("CLI must execute");
    assert!(
        output.status.success(),
        "command {args:?} failed\nstdout:\n{}\nstderr:\n{}",
        String::from_utf8_lossy(&output.stdout),
        String::from_utf8_lossy(&output.stderr)
    );
    output
}

fn stdout(output: &Output) -> String {
    String::from_utf8(output.stdout.clone()).expect("CLI output must be UTF-8")
}

#[test]
fn swiss_cli_lifecycle_reports_state() {
    let state = state_path("lifecycle");

    let created = run(&state, &["new", "--seed", "42"]);
    assert!(stdout(&created).contains("Created 'UEFA Champions League' with 32 clubs"));

    let fixtures = run(&state, &["fixtures"]);
    let fixtures_text = stdout(&fixtures);
    assert!(fixtures_text.contains("Round 1 fixtures"));
    assert_eq!(
        fixtures_text
            .lines()
            .filter(|line| line.contains(" vs "))
            .count(),
        16
    );

    let simulated = run(&state, &["simulate"]);
    assert!(stdout(&simulated).contains("Simulated 16 matches"));

    let standings = run(&state, &["standings"]);
    let standings_text = stdout(&standings);
    assert!(standings_text.contains("Buch"));
    assert!(standings_text.contains("Real Madrid"));

    let stats = run(&state, &["stats"]);
    assert!(stdout(&stats).contains("Matches played: 16/240"));

    let info = run(&state, &["info"]);
    assert!(stdout(&info).contains("UEFA Champions League"));

    let export = run(&state, &["export"]);
    let exported: serde_json::Value = serde_json::from_str(&stdout(&export)).unwrap();
    assert_eq!(exported["seed"], 42);
    assert_eq!(exported["clubs"].as_array().unwrap().len(), 32);
    assert_eq!(exported["rounds"].as_array().unwrap().len(), 1);

    let _ = std::fs::remove_file(state);
}

#[test]
fn cli_rejects_incomplete_round_before_generating_fixtures() {
    let state = state_path("incomplete");
    run(&state, &["new", "--seed", "7"]);
    run(&state, &["fixtures"]);

    let output = Command::new(env!("CARGO_BIN_EXE_champions-league"))
        .arg("--state")
        .arg(&state)
        .arg("fixtures")
        .output()
        .expect("CLI must execute");
    assert!(!output.status.success());
    assert!(String::from_utf8_lossy(&output.stderr).contains("current round is not complete"));

    let _ = std::fs::remove_file(state);
}

#[test]
fn cli_supports_manual_results_targeted_simulation_random_and_custom_clubs() {
    let state = state_path("manual");
    run(&state, &["new", "--seed", "11"]);
    run(&state, &["fixtures"]);

    let manual = run(
        &state,
        &[
            "result", "--round", "1", "--m", "0", "--home", "2", "--away", "1",
        ],
    );
    assert!(stdout(&manual).contains("R1 M1"));

    let one_match = run(&state, &["simulate", "--round", "1", "--m", "1"]);
    assert!(stdout(&one_match).contains("R1 M2"));

    let rest_of_round = run(&state, &["simulate", "--round", "1"]);
    assert!(stdout(&rest_of_round).contains("Simulated 14 matches in round 1"));

    let random_state = state_path("random");
    let random = run(&random_state, &["new", "--seed", "12", "--random"]);
    assert!(stdout(&random).contains("with 32 clubs"));
    let _ = std::fs::remove_file(random_state);

    let clubs_path = state_path("clubs").with_extension("csv");
    let mut csv = String::from("id,name,country,coefficient,attack,defence\n");
    for index in 0..32 {
        csv.push_str(&format!(
            "club-{index},Club {index},Testland,{:.1},{},{}\n",
            90.0 - index as f64,
            80 - index % 5,
            79 - index % 7
        ));
    }
    std::fs::write(&clubs_path, csv).unwrap();
    let custom_state = state_path("custom");
    let custom = run(
        &custom_state,
        &[
            "new",
            "--seed",
            "13",
            "--clubs",
            clubs_path.to_str().unwrap(),
            "--name",
            "Custom Europe",
        ],
    );
    assert!(stdout(&custom).contains("Created 'Custom Europe' with 32 clubs"));
    let exported = run(&custom_state, &["export"]);
    assert!(stdout(&exported).contains("Club 0"));

    let _ = std::fs::remove_file(state);
    let _ = std::fs::remove_file(custom_state);
    let _ = std::fs::remove_file(clubs_path);
}

#[test]
fn cli_rejects_match_index_without_round() {
    let state = state_path("invalid-options");
    run(&state, &["new", "--seed", "7"]);
    run(&state, &["fixtures"]);

    let output = Command::new(env!("CARGO_BIN_EXE_champions-league"))
        .arg("--state")
        .arg(&state)
        .args(["simulate", "--m", "0"])
        .output()
        .expect("CLI must execute");
    assert!(!output.status.success());
    assert!(String::from_utf8_lossy(&output.stderr).contains("--m requires --round"));

    let _ = std::fs::remove_file(state);
}
