#![no_std]
//! Deliberately awkward behaviour for FreezeDrill's integration tests. Not a sample.

use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype, panic_with_error, token, vec, Address, BytesN, Env, Map, Vec,
};

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    NothingToClaim = 1,
    NotRegistered = 2,
    /// Deliberately the same number as the asset contract's BalanceDeauthorized.
    NeedsReview = 11,
}

#[contracttype]
enum Key {
    Token,
    Payer,
    Recipients,
    Registered,
    Paid(Address),
}

#[contracttype]
pub struct Receipt {
    pub id: u64,
    pub owner: Address,
    pub tag: BytesN<4>,
}

#[contracttype]
#[derive(PartialEq)]
pub enum Kind {
    Any,
    UpTo(u32),
}

const SHARE: i128 = 100_000_000; // 10 tokens

fn token_client(env: &Env) -> token::Client<'_> {
    token::Client::new(env, &env.storage().instance().get(&Key::Token).unwrap())
}

fn recipients(env: &Env) -> Vec<Address> {
    env.storage().instance().get(&Key::Recipients).unwrap()
}

#[contract]
pub struct Fixtures;

#[contractimpl]
impl Fixtures {
    pub fn __constructor(env: Env, token: Address, payer: Address, recipients: Vec<Address>) {
        let store = env.storage().instance();
        store.set(&Key::Token, &token);
        store.set(&Key::Payer, &payer);
        store.set(&Key::Recipients, &recipients);
    }

    pub fn fund(env: Env) {
        let payer: Address = env.storage().instance().get(&Key::Payer).unwrap();
        payer.require_auth();
        let total = SHARE * recipients(&env).len() as i128;
        token_client(&env).transfer(&payer, &env.current_contract_address(), &total);
    }

    /// Nondeterministic footprint: a random recipient takes everything.
    pub fn draw(env: Env) {
        let to = recipients(&env);
        let winner = to.get(env.prng().gen_range::<u64>(0..to.len() as u64) as u32).unwrap();
        let me = env.current_contract_address();
        let token = token_client(&env);
        token.transfer(&me, &winner, &token.balance(&me));
    }

    /// Nondeterministic amounts with a fixed footprint: succeeds on chain.
    pub fn split(env: Env) {
        let amount = 1 + env.prng().gen_range::<u64>(0..SHARE as u64) as i128;
        let to = recipients(&env).get(0).unwrap();
        token_client(&env).transfer(&env.current_contract_address(), &to, &amount);
    }

    /// Skips recipients that are frozen now; `pay` later pays the rest in one transaction.
    pub fn register(env: Env) {
        let store = env.storage().instance();
        let payer: Address = store.get(&Key::Payer).unwrap();
        payer.require_auth();
        let asset: Address = store.get(&Key::Token).unwrap();
        let asset = token::StellarAssetClient::new(&env, &asset);
        let mut registered = vec![&env];
        for to in recipients(&env).iter() {
            if asset.authorized(&to) {
                registered.push_back(to);
            }
        }
        store.set(&Key::Registered, &registered);
        let total = SHARE * registered.len() as i128;
        token_client(&env).transfer(&payer, &env.current_contract_address(), &total);
    }

    pub fn pay(env: Env) -> Result<(), Error> {
        let registered: Vec<Address> = env
            .storage()
            .instance()
            .get(&Key::Registered)
            .ok_or(Error::NotRegistered)?;
        for to in registered.iter() {
            token_client(&env).transfer(&env.current_contract_address(), &to, &SHARE);
        }
        Ok(())
    }

    /// Pays everyone at once...
    pub fn distribute(env: Env) {
        for to in recipients(&env).iter() {
            env.storage().instance().set(&Key::Paid(to.clone()), &true);
            token_client(&env).transfer(&env.current_contract_address(), &to, &SHARE);
        }
    }

    /// ...with a way out for one recipient if that fails.
    pub fn claim(env: Env, to: Address) -> Result<(), Error> {
        to.require_auth();
        let paid = Key::Paid(to.clone());
        if env.storage().instance().has(&paid) || !recipients(&env).contains(&to) {
            return Err(Error::NothingToClaim);
        }
        env.storage().instance().set(&paid, &true);
        token_client(&env).transfer(&env.current_contract_address(), &to, &SHARE);
        Ok(())
    }

    pub fn deposit(env: Env, from: Address, amount: i128) {
        from.require_auth();
        token_client(&env).transfer(&from, &env.current_contract_address(), &amount);
    }

    /// Needlessly routes a payment through the contract instead of from -> to.
    pub fn route(env: Env, from: Address, to: Address, amount: i128) {
        from.require_auth();
        let me = env.current_contract_address();
        let token = token_client(&env);
        token.transfer(&from, &me, &amount);
        token.transfer(&me, &to, &amount);
    }

    /// Returns a receipt that `redeem` wants back, to exercise argument types.
    pub fn open(env: Env, from: Address, amount: i128) -> Receipt {
        Self::deposit(env.clone(), from.clone(), amount);
        Receipt { id: 7, owner: from, tag: BytesN::from_array(&env, &[0xab; 4]) }
    }

    pub fn redeem(
        env: Env,
        receipt: Receipt,
        kind: Kind,
        limits: Map<u64, i64>,
        note: Option<u32>,
    ) {
        receipt.owner.require_auth();
        assert!(receipt.id == 7 && receipt.tag == BytesN::from_array(&env, &[0xab; 4]));
        assert!(kind == Kind::UpTo(3) && limits.get(1) == Some(-1) && limits.get(2) == Some(2));
        assert!(note.is_none());
        token_client(&env).transfer(&env.current_contract_address(), &receipt.owner, &SHARE);
    }

    /// Needs two signatures: the payer's and the recipient's.
    pub fn joint(env: Env, payer: Address, to: Address) {
        payer.require_auth();
        to.require_auth();
        token_client(&env).transfer(&env.current_contract_address(), &to, &SHARE);
    }

    /// Catches the asset contract's refusal, then fails with its own error #11.
    pub fn settle(env: Env, to: Address) -> Result<(), Error> {
        to.require_auth();
        let me = env.current_contract_address();
        if token_client(&env).try_transfer(&me, &to, &SHARE).is_err() {
            return Err(Error::NeedsReview);
        }
        Ok(())
    }

    /// The same, failing with `panic_with_error!` instead of a returned error.
    pub fn settle_panic(env: Env, to: Address) {
        to.require_auth();
        let me = env.current_contract_address();
        if token_client(&env).try_transfer(&me, &to, &SHARE).is_err() {
            panic_with_error!(&env, Error::NeedsReview);
        }
    }
}
