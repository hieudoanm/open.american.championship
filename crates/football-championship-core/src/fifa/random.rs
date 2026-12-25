/// FNV-1a 32-bit hash over UTF-16 code units, matching the TypeScript
/// `charCodeAt` semantics of the original engine.
pub fn hash_string(value: &str) -> u32 {
    let mut hash: u32 = 2166136261;
    for unit in value.encode_utf16() {
        hash ^= unit as u32;
        hash = hash.wrapping_mul(16777619);
    }
    hash
}

#[derive(Clone, Debug)]
pub struct Rng {
    state: u32,
}

impl Rng {
    pub fn new(seed: &str) -> Self {
        let hash = hash_string(seed);
        Self {
            state: if hash == 0 { 1 } else { hash },
        }
    }

    /// Deterministic value in [0, 1).
    pub fn next_f64(&mut self) -> f64 {
        self.state = self.state.wrapping_add(0x6d2b79f5);
        let mut value = self.state;
        value = (value ^ (value >> 15)).wrapping_mul(value | 1);
        value ^= value.wrapping_add((value ^ (value >> 7)).wrapping_mul(value | 61));
        ((value ^ (value >> 14)) as f64) / 4294967296.0
    }
}

pub fn create_rng(seed: &str) -> Rng {
    Rng::new(seed)
}

pub fn clamp(value: f64, minimum: f64, maximum: f64) -> f64 {
    value.min(maximum).max(minimum)
}

pub fn poisson(lambda: f64, rng: &mut Rng) -> u32 {
    let limit = (-lambda).exp();
    let mut product = 1.0;
    let mut count = 0u32;
    loop {
        count += 1;
        product *= rng.next_f64();
        if !(product > limit && count < 12) {
            break;
        }
    }
    count - 1
}
