import Lean
open Lean Elab Tactic Meta

/-- Runs a tactic and logs the goals before and after it as JSON, then admits whatever is left. -/
elab "morph " t:tacticSeq : tactic => do
  let goals : TacticM (Array Json) := do
    (← getUnsolvedGoals).toArray.mapM fun g => return Json.str (toString (← ppGoal g))
  let before ← goals
  evalTactic t
  let after ← goals
  logInfo (Json.compress (Json.mkObj [("before", .arr before), ("after", .arr after)]))
  for g in ← getUnsolvedGoals do g.admit
