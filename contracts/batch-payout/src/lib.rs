#![no_std]
//! Push-based payout: one `distribute()` pays every recipient in one transaction.
//!
//! Deliberately fragile: if the asset issuer freezes a single recipient, the
//! whole transaction reverts and nobody is paid. FreezeDrill exists to show this.

use soroban_sdk::{contract, contracterror, contractimpl, contracttype, token, Address, Env, Vec};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    BadShares = 1,
    AlreadyFunded = 2,
    NotFunded = 3,
    AlreadyDistributed = 4,
}

#[contracttype]
#[derive(Clone)]
pub struct Share {
    pub to: Address,
    pub amount: i128,
}

#[contracttype]
#[derive(Clone, Copy, PartialEq)]
pub enum Status {
    Open,
    Funded,
    Distributed,
}

#[contracttype]
enum Key {
    Token,
    Payer,
    Shares,
    Status,
}

const DAY: u32 = 17_280;
const TTL_THRESHOLD: u32 = 30 * DAY;
const TTL_EXTEND: u32 = 90 * DAY;
/// Keeps `distribute()` within one transaction's resource limits.
const MAX_RECIPIENTS: u32 = 20;

fn extend(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_THRESHOLD, TTL_EXTEND);
}

fn status(env: &Env) -> Status {
    env.storage().instance().get(&Key::Status).unwrap()
}

#[contract]
pub struct BatchPayout;

#[contractimpl]
impl BatchPayout {
    pub fn __constructor(
        env: Env,
        token: Address,
        payer: Address,
        recipients: Vec<Address>,
        amounts: Vec<i128>,
    ) -> Result<(), Error> {
        if recipients.is_empty()
            || recipients.len() > MAX_RECIPIENTS
            || recipients.len() != amounts.len()
        {
            return Err(Error::BadShares);
        }
        let mut shares = Vec::new(&env);
        let mut total: i128 = 0;
        for (to, amount) in recipients.iter().zip(amounts.iter()) {
            if amount <= 0 {
                return Err(Error::BadShares);
            }
            total = total.checked_add(amount).ok_or(Error::BadShares)?;
            shares.push_back(Share { to, amount });
        }
        let store = env.storage().instance();
        store.set(&Key::Token, &token);
        store.set(&Key::Payer, &payer);
        store.set(&Key::Shares, &shares);
        store.set(&Key::Status, &Status::Open);
        extend(&env);
        Ok(())
    }

    /// Payer moves the exact total of all shares into the contract.
    pub fn fund(env: Env) -> Result<(), Error> {
        let store = env.storage().instance();
        let payer: Address = store.get(&Key::Payer).unwrap();
        payer.require_auth();
        if status(&env) != Status::Open {
            return Err(Error::AlreadyFunded);
        }
        let shares: Vec<Share> = store.get(&Key::Shares).unwrap();
        let total: i128 = shares.iter().map(|s| s.amount).sum();
        store.set(&Key::Status, &Status::Funded);
        extend(&env);
        let token: Address = store.get(&Key::Token).unwrap();
        token::Client::new(&env, &token).transfer(&payer, &env.current_contract_address(), &total);
        Ok(())
    }

    /// Payer pays everyone at once. All transfers succeed or none do.
    pub fn distribute(env: Env) -> Result<(), Error> {
        let store = env.storage().instance();
        let payer: Address = store.get(&Key::Payer).unwrap();
        payer.require_auth();
        match status(&env) {
            Status::Open => return Err(Error::NotFunded),
            Status::Distributed => return Err(Error::AlreadyDistributed),
            Status::Funded => {}
        }
        store.set(&Key::Status, &Status::Distributed);
        extend(&env);
        let token: Address = store.get(&Key::Token).unwrap();
        let client = token::Client::new(&env, &token);
        let shares: Vec<Share> = store.get(&Key::Shares).unwrap();
        for share in shares.iter() {
            client.transfer(&env.current_contract_address(), &share.to, &share.amount);
        }
        Ok(())
    }
}

#[cfg(test)]
mod test;
