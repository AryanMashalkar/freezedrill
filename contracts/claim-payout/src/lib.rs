#![no_std]
//! Pull-based payout: each recipient claims their own share.
//!
//! A frozen recipient only blocks its own claim. There is no function that lets
//! the payer (or anyone else) move another recipient's share.

use soroban_sdk::{contract, contracterror, contractimpl, contracttype, token, Address, Env, Vec};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    BadShares = 1,
    AlreadyFunded = 2,
    NotFunded = 3,
    NothingToClaim = 4,
}

#[contracttype]
enum Key {
    Token,
    Payer,
    Total,
    Funded,
    Share(Address),
}

const DAY: u32 = 17_280;
const TTL_THRESHOLD: u32 = 30 * DAY;
const TTL_EXTEND: u32 = 90 * DAY;
/// Bounds the constructor's writes to what fits in one transaction.
const MAX_RECIPIENTS: u32 = 20;

fn extend_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(TTL_THRESHOLD, TTL_EXTEND);
}

fn extend_share(env: &Env, key: &Key) {
    env.storage()
        .persistent()
        .extend_ttl(key, TTL_THRESHOLD, TTL_EXTEND);
}

#[contract]
pub struct ClaimPayout;

#[contractimpl]
impl ClaimPayout {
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
        let mut total: i128 = 0;
        for (to, amount) in recipients.iter().zip(amounts.iter()) {
            let key = Key::Share(to);
            if amount <= 0 || env.storage().persistent().has(&key) {
                return Err(Error::BadShares);
            }
            total = total.checked_add(amount).ok_or(Error::BadShares)?;
            env.storage().persistent().set(&key, &amount);
            extend_share(&env, &key);
        }
        let store = env.storage().instance();
        store.set(&Key::Token, &token);
        store.set(&Key::Payer, &payer);
        store.set(&Key::Total, &total);
        store.set(&Key::Funded, &false);
        extend_instance(&env);
        Ok(())
    }

    /// Payer moves the exact total of all shares into the contract.
    pub fn fund(env: Env) -> Result<(), Error> {
        let store = env.storage().instance();
        let payer: Address = store.get(&Key::Payer).unwrap();
        payer.require_auth();
        if store.get(&Key::Funded).unwrap() {
            return Err(Error::AlreadyFunded);
        }
        let total: i128 = store.get(&Key::Total).unwrap();
        store.set(&Key::Funded, &true);
        extend_instance(&env);
        let token: Address = store.get(&Key::Token).unwrap();
        token::Client::new(&env, &token).transfer(&payer, &env.current_contract_address(), &total);
        Ok(())
    }

    /// `recipient` takes its own share. A failed transfer reverts everything,
    /// so the share stays claimable (for example after an unfreeze).
    pub fn claim(env: Env, recipient: Address) -> Result<(), Error> {
        recipient.require_auth();
        let store = env.storage().instance();
        if !store.get::<_, bool>(&Key::Funded).unwrap() {
            return Err(Error::NotFunded);
        }
        let key = Key::Share(recipient.clone());
        let amount: i128 = env
            .storage()
            .persistent()
            .get(&key)
            .ok_or(Error::NothingToClaim)?;
        env.storage().persistent().remove(&key);
        extend_instance(&env);
        let token: Address = store.get(&Key::Token).unwrap();
        token::Client::new(&env, &token).transfer(
            &env.current_contract_address(),
            &recipient,
            &amount,
        );
        Ok(())
    }
}

#[cfg(test)]
mod test;
