extern crate std;

use super::*;
use soroban_sdk::testutils::{Address as _, IssuerFlags, MockAuth, MockAuthInvoke};
use soroban_sdk::{token::StellarAssetClient, vec, IntoVal};

struct World {
    env: Env,
    client: BatchPayoutClient<'static>,
    asset: StellarAssetClient<'static>,
    payer: Address,
    alice: Address,
    bob: Address,
}

fn world() -> World {
    let env = Env::default();
    env.mock_all_auths();
    let sac = env.register_stellar_asset_contract_v2(Address::generate(&env));
    sac.issuer().set_flag(IssuerFlags::RevocableFlag);
    sac.issuer().set_flag(IssuerFlags::ClawbackEnabledFlag);
    let (payer, alice, bob) = (
        Address::generate(&env),
        Address::generate(&env),
        Address::generate(&env),
    );
    let id = env.register(
        BatchPayout,
        (
            sac.address(),
            payer.clone(),
            vec![&env, alice.clone(), bob.clone()],
            vec![&env, 30_i128, 70_i128],
        ),
    );
    let asset = StellarAssetClient::new(&env, &sac.address());
    asset.mint(&payer, &100);
    let client = BatchPayoutClient::new(&env, &id);
    World {
        env,
        client,
        asset,
        payer,
        alice,
        bob,
    }
}

fn balance(w: &World, who: &Address) -> i128 {
    token::Client::new(&w.env, &w.asset.address).balance(who)
}

#[test]
fn pays_everyone() {
    let w = world();
    w.client.fund();
    w.client.distribute();
    assert_eq!((balance(&w, &w.alice), balance(&w, &w.bob)), (30, 70));
}

#[test]
fn one_frozen_recipient_blocks_everyone() {
    let w = world();
    w.client.fund();
    w.asset.set_authorized(&w.alice, &false);
    assert!(w.client.try_distribute().is_err());
    assert_eq!(balance(&w, &w.bob), 0);
    assert_eq!(balance(&w, &w.client.address), 100);
}

#[test]
fn clawback_of_contract_balance_blocks_everyone() {
    let w = world();
    w.client.fund();
    w.asset.clawback(&w.client.address, &1);
    assert!(w.client.try_distribute().is_err());
    assert_eq!(balance(&w, &w.bob), 0);
}

#[test]
fn state_errors() {
    let w = world();
    assert_eq!(w.client.try_distribute(), Err(Ok(Error::NotFunded)));
    w.client.fund();
    assert_eq!(w.client.try_fund(), Err(Ok(Error::AlreadyFunded)));
    w.client.distribute();
    assert_eq!(
        w.client.try_distribute(),
        Err(Ok(Error::AlreadyDistributed))
    );
}

#[test]
fn only_payer_can_distribute() {
    let w = world();
    w.client.fund();
    w.env.mock_auths(&[MockAuth {
        address: &w.alice,
        invoke: &MockAuthInvoke {
            contract: &w.client.address,
            fn_name: "distribute",
            args: ().into_val(&w.env),
            sub_invokes: &[],
        },
    }]);
    assert!(w.client.try_distribute().is_err());
    assert_eq!(balance(&w, &w.payer), 0);
    assert_eq!(balance(&w, &w.client.address), 100);
}

#[test]
#[should_panic]
fn rejects_mismatched_shares() {
    let env = Env::default();
    let a = Address::generate(&env);
    env.register(
        BatchPayout,
        (a.clone(), a.clone(), vec![&env, a], Vec::<i128>::new(&env)),
    );
}
