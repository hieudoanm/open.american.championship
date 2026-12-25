/// JavaScript-compatible FNV-1a hash over UTF-16 code units.
pub fn hash_string(value: &str) -> u32 {
    let mut hash = 2_166_136_261u32;
    for unit in value.encode_utf16() {
        hash ^= u32::from(unit);
        hash = hash.wrapping_mul(16_777_619);
    }
    hash
}

/// JavaScript-compatible deterministic 32-bit PRNG.
#[derive(Clone, Debug)]
pub struct Rng {
    state: u32,
}

impl Rng {
    pub fn new(seed: &str) -> Self {
        let hashed = hash_string(seed);
        Self {
            state: if hashed == 0 { 0x9e37_79b9 } else { hashed },
        }
    }

    pub fn next_f64(&mut self) -> f64 {
        self.state = self.state.wrapping_add(0x6d2b_79f5);
        let mut t = self.state;
        t = (t ^ (t >> 15)).wrapping_mul(t | 1);
        t ^= t.wrapping_add((t ^ (t >> 7)).wrapping_mul(t | 61));
        f64::from(t ^ (t >> 14)) / 4_294_967_296.0
    }
}

pub fn create_rng(seed: &str) -> Rng {
    Rng::new(seed)
}

pub fn clamp(value: f64, minimum: f64, maximum: f64) -> f64 {
    value.clamp(minimum, maximum)
}

pub fn poisson(lambda: f64, rng: &mut Rng) -> u32 {
    let limit = (-lambda).exp();
    let mut count = 0u32;
    let mut product = 1.0f64;
    loop {
        count += 1;
        product *= rng.next_f64();
        if product <= limit || count >= 12 {
            break;
        }
    }
    count - 1
}

pub fn base36(mut value: u32) -> String {
    const DIGITS: &[u8; 36] = b"0123456789abcdefghijklmnopqrstuvwxyz";
    if value == 0 {
        return "0".to_string();
    }
    let mut out = Vec::new();
    while value > 0 {
        out.push(DIGITS[(value % 36) as usize]);
        value /= 36;
    }
    out.iter().rev().map(|byte| char::from(*byte)).collect()
}

pub fn to_base36(value: u32) -> String {
    base36(value)
}

/// Pick an item using the next PRNG value. Returns `None` for an empty slice.
pub fn pick<'a, T>(rng: &mut Rng, items: &'a [T]) -> Option<&'a T> {
    if items.is_empty() {
        return None;
    }
    items.get((rng.next_f64() * items.len() as f64) as usize)
}
