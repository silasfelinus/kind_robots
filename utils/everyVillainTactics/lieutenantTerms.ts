import type { SignaturePowerId } from '../cometAcademy/specialPowers'

/** Authored conditions grounded in the canonical lieutenant agendas. Defection
 * is testimony and refusal of orders, not automatic recruitment. */
export const LIEUTENANT_TERMS: Readonly<Record<SignaturePowerId, {
  offer: string
  surrender: string
  defection: string
}>> = {
  "accident-fire": {
    "offer": "Keep the kitchens open and release the workers' insurance records.",
    "surrender": "The workers get a say in their own settlement.",
    "defection": "I will testify about Backdraft's fraudulent claims."
  },
  "accident-air": {
    "offer": "Evacuate the hospital before touching the vault.",
    "surrender": "My patients go first. Then I surrender.",
    "defection": "I'll give the rescue crews Skyline's evacuation plans."
  },
  "accident-earth": {
    "offer": "Recognize the Wreckers' union and halt unsafe tunnel orders.",
    "surrender": "The drum goes quiet when the tunnels are safe.",
    "defection": "I'll testify against the quarry's unsafe orders."
  },
  "accident-water": {
    "offer": "Restore the public water supply without extortion.",
    "surrender": "No household pays for its next breath of water.",
    "defection": "I'll expose the payment ledger and the diversion valves."
  },
  "accident-discipline": {
    "offer": "Guarantee recovery time for injured crew members.",
    "surrender": "Nobody else has to march on a broken leg.",
    "defection": "I'll disclose the casualty schedules and refuse further orders."
  },
  "accident-genius": {
    "offer": "Protect the students and credit their research.",
    "surrender": "They are people, not experimental variables.",
    "defection": "I'll release the records of the unauthorized experiments."
  },
  "accident-birthright": {
    "offer": "Reserve the trademark funds for public defenders.",
    "surrender": "The law must serve the people outside the boardroom.",
    "defection": "I'll expose the monopoly contracts."
  },
  "accident-social": {
    "offer": "Release the audience from compulsory broadcast contracts.",
    "surrender": "They can leave the show whenever they want.",
    "defection": "I'll hand over the signed coercive contracts."
  },
  "mutant-fire": {
    "offer": "Preserve the testimony without exposing vulnerable witnesses.",
    "surrender": "Burn the surveillance records, not the history.",
    "defection": "I'll identify the archive orders and protect the witnesses."
  },
  "mutant-air": {
    "offer": "Give whistleblowers a safe confidential channel.",
    "surrender": "No more selling their secrets to the highest bidder.",
    "defection": "I'll testify without revealing my sources' identities."
  },
  "mutant-earth": {
    "offer": "Secure a safe evacuation route for the squatters.",
    "surrender": "Nobody gets buried under a development permit.",
    "defection": "I'll identify the condemned structures and abandon the demolition orders."
  },
  "mutant-water": {
    "offer": "Guarantee safe harbor without protection payments.",
    "surrender": "My people need docks, not tribute.",
    "defection": "I'll disclose the extortion routes and stand against the blockade."
  },
  "mutant-discipline": {
    "offer": "Protect students from forced recruitment.",
    "surrender": "The dance school stays a school.",
    "defection": "I'll release the recruitment orders and refuse the next count."
  },
  "mutant-genius": {
    "offer": "Audit the model with the people it excluded.",
    "surrender": "The missing data belongs to living people.",
    "defection": "I'll turn over the discriminatory model's audit trail."
  },
  "mutant-birthright": {
    "offer": "Give shelter residents control over their own doors.",
    "surrender": "Their keys belong to them.",
    "defection": "I'll document Seraphine's coercive shelter orders."
  },
  "mutant-social": {
    "offer": "Let members leave without losing their community.",
    "surrender": "Belonging cannot depend on a false memory.",
    "defection": "I'll expose the false introductions and stop the manipulation."
  },
  "tech-fire": {
    "offer": "Free factory workers and keep their safety equipment.",
    "surrender": "Armor protects workers, not the gates.",
    "defection": "I'll disclose the factory confinement orders."
  },
  "tech-air": {
    "offer": "Secure an independent evacuation corridor.",
    "surrender": "No more passengers lost to a bad clearance.",
    "defection": "I'll give the rescuers the flight-control records."
  },
  "tech-earth": {
    "offer": "Reserve safe housing for the builders.",
    "surrender": "A building means nothing without its people.",
    "defection": "I'll testify about the unsafe construction orders."
  },
  "tech-water": {
    "offer": "Protect the rescued and account for the missing cargo.",
    "surrender": "Rescue is not a license to loot.",
    "defection": "I'll release the manifests and cooperate with the investigation."
  },
  "tech-discipline": {
    "offer": "Offer voluntary rescue work instead of forced service.",
    "surrender": "Nobody gets drafted into my next brigade.",
    "defection": "I'll expose the expendable troop orders."
  },
  "tech-genius": {
    "offer": "Give the machines a right to refuse commands.",
    "surrender": "Mabel's recipes don't need obedient prisoners.",
    "defection": "I'll release the control logs and disable compulsory commands."
  },
  "tech-birthright": {
    "offer": "Protect the safety inventions from weapons profiteering.",
    "surrender": "Safety was never meant to be a premium subscription.",
    "defection": "I'll disclose the contracts selling arms to both sides."
  },
  "tech-social": {
    "offer": "Preserve the authentic footage and correct the fabricated records.",
    "surrender": "The truth gets the final cut.",
    "defection": "I'll hand over the unedited evidence."
  },
  "magic-fire": {
    "offer": "Negotiate the fire spirit's release without binding it again.",
    "surrender": "The flame must choose its own altar.",
    "defection": "I'll testify about the binding ritual and abandon Hollis's orders."
  },
  "magic-air": {
    "offer": "Keep forbidden books accessible with safeguards for readers.",
    "surrender": "Knowledge needn't demand a sacrifice.",
    "defection": "I'll reveal the dangerous catalog entries and oppose the lethal restrictions."
  },
  "magic-earth": {
    "offer": "Protect the forest and give humans a fair hearing.",
    "surrender": "The woods are not a courtroom without appeal.",
    "defection": "I'll oppose Willa's ultimatum and disclose the exclusion decrees."
  },
  "magic-water": {
    "offer": "Protect one unaltered future from the mirror's erasure.",
    "surrender": "One tomorrow must belong to itself.",
    "defection": "I'll identify the erased futures and stop serving Caspian's revisions."
  },
  "magic-discipline": {
    "offer": "Honor the founding protection vow over cruel orders.",
    "surrender": "An oath cannot justify its own betrayal.",
    "defection": "I'll present the founding vow as evidence against Ada's commands."
  },
  "magic-genius": {
    "offer": "Allow compassion to guide the proof.",
    "surrender": "Let the theorem make room for mercy.",
    "defection": "I'll reveal the coercive experiments and abandon them."
  },
  "magic-birthright": {
    "offer": "Let living relatives choose their own futures.",
    "surrender": "The family name is not a sentence.",
    "defection": "I'll release the ancestral claims and testify about their coercion."
  },
  "magic-social": {
    "offer": "Release performers from compulsory contracts.",
    "surrender": "A curtain call must be voluntary.",
    "defection": "I'll hand over the binding contracts and refuse the next performance."
  },
  "alien-fire": {
    "offer": "Provide genuine sanctuary for the refugees.",
    "surrender": "The sails come down if my people have a home.",
    "defection": "I'll surrender the weapons and identify the privateering orders."
  },
  "alien-air": {
    "offer": "Negotiate peace without compulsory annexation.",
    "surrender": "A treaty needs two willing signatures.",
    "defection": "I'll disclose the annexation mandate and reopen negotiations."
  },
  "alien-earth": {
    "offer": "Preserve the evidence and return the collected people.",
    "surrender": "An archive must not become another cage.",
    "defection": "I'll identify the collectors and surrender the evidence."
  },
  "alien-water": {
    "offer": "End the pollution without sacrificing sailors.",
    "surrender": "No innocent crew goes under for this.",
    "defection": "I'll testify about the trade violations and stop the drowning orders."
  },
  "alien-discipline": {
    "offer": "Allow recruits to refuse military service.",
    "surrender": "Their choice matters more than my banner.",
    "defection": "I'll expose the conscription rolls and reject forced orders."
  },
  "alien-genius": {
    "offer": "Require informed consent before experimenting on other species.",
    "surrender": "Safety is not ownership of another future.",
    "defection": "I'll disclose the unauthorized trials and stop the rewrites."
  },
  "alien-birthright": {
    "offer": "Demand voluntary allegiance before any coronation.",
    "surrender": "A throne cannot compel its subjects.",
    "defection": "I'll reveal the coerced oaths and abandon the forced procession."
  },
  "alien-social": {
    "offer": "Protect isolated people without forcing them into the hive.",
    "surrender": "Company must be chosen, not imposed.",
    "defection": "I'll release the captive identities and refuse the binding command."
  },
  "psychic-fire": {
    "offer": "Provide Cassidy genuine care without violent prescriptions.",
    "surrender": "The clinic must heal, not frighten.",
    "defection": "I'll turn over the treatment records and end the nightmare attacks."
  },
  "psychic-air": {
    "offer": "Secure the city's foundations and spare its residents.",
    "surrender": "A little spectacle is no excuse for a falling tower.",
    "defection": "I'll disclose the sabotage plans and help secure the anchors."
  },
  "psychic-earth": {
    "offer": "Make testimony available regardless of wealth.",
    "surrender": "Truth must not be sold by the pound.",
    "defection": "I'll release the suppressed testimony and refuse the false verdicts."
  },
  "psychic-water": {
    "offer": "Protect grieving people without punishing strangers.",
    "surrender": "Our sorrow cannot be another person's sentence.",
    "defection": "I'll disclose the forced grief rituals and end the coercion."
  },
  "psychic-discipline": {
    "offer": "Keep recovered books accessible to ordinary readers.",
    "surrender": "The library belongs to its readers.",
    "defection": "I'll reveal the restricted collection and stop the suppression orders."
  },
  "psychic-genius": {
    "offer": "Respect private memories and consent to disclosure.",
    "surrender": "No calculation is worth stealing a person's past.",
    "defection": "I'll expose the unauthorized audits without revealing private memories."
  },
  "psychic-birthright": {
    "offer": "Give Celestine the freedom to choose her future.",
    "surrender": "A forecast is not a verdict.",
    "defection": "I'll disclose the manipulated predictions and refuse the forced outcome."
  },
  "psychic-social": {
    "offer": "Preserve the victims' testimony and correct the accusations.",
    "surrender": "They deserve a public correction, not another headline.",
    "defection": "I'll surrender the dossier and testify against the fabricated stories."
  }
}
