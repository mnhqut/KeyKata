import Mathlib
open Lean Elab Tactic Meta
open Function Set

/-- Types of the binders named `v0`, `v1`, … in reading order (the canonical printer uses these names). -/
partial def sayBinders (e : Expr) : MetaM (Array String) := do
  match e with
  | .lam n t b bi | .forallE n t b bi =>
    -- A function type also remembers the name of its argument.
    if e.isForall && !(← isProp e) then return #[]
    let inner ← withLocalDecl n bi t fun x => sayBinders (b.instantiate1 x)
    let s := n.eraseMacroScopes.toString
    if s.startsWith "v" && (s.drop 1).isNat then
      return #[toString (← ppExpr t)] ++ (← sayBinders t) ++ inner
    return (← sayBinders t) ++ inner
  | .app f a => return (← sayBinders f) ++ (← sayBinders a)
  | .mdata _ b => sayBinders b
  | _ => return #[]

/-- Logs the binder types of a term as a JSON list. -/
elab "say_types " t:term : tactic => withMainContext do
  let e ← instantiateMVars (← Term.withSynthesize <| Term.elabTerm t none)
  if e.hasExprMVar then throwError "unknown types in {e}"
  logInfo (Json.compress (Json.arr ((← sayBinders e).map Json.str)))
  evalTactic (← `(tactic| trivial))

/-- Two readings of one sentence: closes `P ↔ Q` or `s = t`. -/
macro "same" : tactic => `(tactic| first
  | exact Iff.rfl
  | exact Set.range_eq_univ.symm
  | rfl
  | grind
  | (constructor <;> intros <;> simp_all <;> grind)
  | (ext; simp; done)
  | (ext; simp; grind)
  | (simp only [eq_comm, and_comm, and_left_comm, or_comm, or_left_comm, add_comm, mul_comm, imp.swap]; done)
  | (simp only [even_iff_exists_two_mul, isSquare_iff_exists_sq, pow_two, Set.disjoint_iff_inter_eq_empty,
      Set.eq_univ_iff_forall, Set.range_eq_univ, Set.eq_empty_iff_forall_notMem, funext_iff, Function.comp_apply,
      Function.Surjective, id, ← Nat.dvd_iff_mod_eq_zero, not_forall, not_exists, Set.mem_union, Set.mem_inter_iff,
      not_and, ne_eq]; done)
  | tauto
  | aesop)
