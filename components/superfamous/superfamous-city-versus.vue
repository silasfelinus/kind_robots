<template>
  <section
    class="@container relative flex h-full min-h-0 flex-col overflow-hidden"
    :data-reduced-motion="props.reducedMotion"
    data-testid="superfamous-city-versus"
  >
    <header class="sf-rail shrink-0">
      <span class="sf-display">{{
        props.legacy ? 'Legacy' : 'City Versus'
      }}</span>
      <span v-if="legacyView" class="sf-t-xs"
        >Act {{ legacyView.chapter }}/3 · {{ legacyView.title }}</span
      >
      <span
        v-if="legacyView?.team"
        class="sf-t-xs"
        :title="legacyView.team.text"
        >{{ legacyView.team.label }}: {{ sfNpc(legacyView.team.npc).alias }}
        {{ legacyView.team.points }}/6</span
      >
      <span
        v-if="
          legacyView?.teamReceipt &&
          city?.match.phase === 'reward' &&
          legacyView.teamReceipt.round === city.match.round
        "
        class="sf-t-xs"
        >Team bonus +{{ legacyView.teamReceipt.amount }}
        {{ legacyView.teamReceipt.resource }}</span
      >
      <span v-if="city"
        >Round {{ city.match.round }}/8 · {{ city.match.phase }}</span
      >
      <details v-if="cityView" class="relative min-w-0">
        <summary class="sf-caps cursor-pointer truncate">
          {{ cityView.villain.title }} · Doom {{ cityView.villain.pressure }}
        </summary>
        <div
          class="sf-panel absolute top-full left-0 z-30 w-64 max-w-[80vw] p-2"
        >
          <p class="sf-display">{{ cityView.villain.scheme }}</p>
          <p class="sf-t-xs">{{ cityView.villain.schemePlan }}</p>
          <template v-if="cityView.villain.incident">
            <p class="sf-display mt-2">{{ cityView.villain.incident.title }}</p>
            <p class="sf-t-xs">{{ cityView.villain.incident.text }}</p>
          </template>
          <p v-if="cityView.villain.incidentResult" class="sf-t-xs mt-2">
            {{ cityView.villain.incidentResult.event.title }} ·
            {{
              cityView.villain.incidentResult.cleared
                ? 'Countered'
                : 'Unresolved'
            }}
            · Doom modifier
            {{ cityView.villain.incidentResult.pressureDelta > 0 ? '+' : ''
            }}{{ cityView.villain.incidentResult.pressureDelta }}
          </p>
        </div>
      </details>
      <button
        class="sf-ghost ml-auto"
        type="button"
        :disabled="!loaded"
        @click="reset"
      >
        {{ props.legacy ? 'New career' : 'New match' }}
      </button>
      <button class="sf-ghost" type="button" :disabled="!loaded" @click="leave">
        Leave
      </button>
    </header>
    <p
      v-if="storageWarning"
      class="shrink-0 bg-warning px-2 text-warning-content"
      role="alert"
    >
      {{ storageWarning }}
    </p>
    <p
      v-if="warning"
      class="shrink-0 bg-warning px-2 text-warning-content"
      role="alert"
    >
      {{ warning }}
    </p>
    <div v-if="!loaded" class="grid min-h-0 flex-1 place-items-center">
      Loading saved progress…
    </div>
    <div
      v-else-if="storageWarning.includes('not been overwritten')"
      class="grid min-h-0 flex-1 place-items-center p-4 text-center"
    >
      <p>
        Use {{ props.legacy ? 'New career' : 'New match' }} to replace this
        unreadable save, or Leave to keep it.
      </p>
    </div>
    <div v-else-if="cover" class="grid min-h-0 flex-1 place-items-center p-3">
      <div class="sf-curtain p-6 text-center">
        <h2 class="sf-display sf-t-xl">Pass to player {{ active + 1 }}</h2>
        <button class="sf-marquee mt-4" type="button" @click="cover = false">
          Ready
        </button>
      </div>
    </div>
    <div v-else-if="!city" class="flex min-h-0 flex-1 flex-col p-2">
      <label
        v-if="!props.legacy && !picks.length && humanCount < seatCount"
        class="sf-rail shrink-0"
      >
        CPU difficulty
        <select
          v-model="journal.cpuDifficulty"
          class="select select-sm"
          aria-label="CPU difficulty"
        >
          <option
            v-for="difficulty in SF_CPU_DIFFICULTIES"
            :key="difficulty"
            :value="difficulty"
          >
            {{ difficulty }}
          </option>
        </select>
      </label>
      <h2 class="sf-display sf-t-lg shrink-0 text-center">
        {{
          props.legacy
            ? 'Choose your career identity'
            : 'Choose your identity · Player ' + (picks.length + 1)
        }}
      </h2>
      <div class="grid min-h-0 flex-1 grid-cols-3 grid-rows-2 gap-2">
        <article
          v-for="id in candidates"
          :key="id"
          class="sf-panel relative isolate min-h-0 overflow-hidden text-left"
        >
          <img
            v-if="art.formArt(id, 1, 'hero').url"
            :src="art.formArt(id, 1, 'hero').url ?? undefined"
            alt=""
            class="absolute inset-0 -z-10 size-full object-cover object-top"
          />
          <button
            class="absolute inset-0"
            type="button"
            :aria-label="'Choose ' + sfNpc(id).alias"
            @click="pick(id)"
          />
          <div
            class="pointer-events-none absolute inset-x-0 bottom-0 bg-black/85 p-2"
          >
            <span class="sf-display block">{{ sfNpc(id).alias }}</span>
            <span class="sf-t-xs">
              {{ sfNpc(id).origin }} · {{ sfNpc(id).affinity }}
            </span>
            <button
              class="sf-ghost sf-t-xs pointer-events-auto mt-1"
              type="button"
              @click="bioTarget = { id, form: 1, face: 'hero' }"
            >
              Read story
            </button>
          </div>
        </article>
      </div>
    </div>
    <template v-else-if="cityView">
      <div
        class="grid shrink-0 gap-1 px-2 py-1"
        :style="{
          gridTemplateColumns:
            'repeat(' + cityView.seats.length + ', minmax(0, 1fr))',
        }"
      >
        <div
          v-for="(seat, index) in cityView.seats"
          :key="index"
          class="sf-seat flex min-w-0 items-center gap-1 p-1"
          :class="{
            'is-turn': index === active,
            'sf-alignment-flip': alignmentChanges.includes(index),
          }"
          :data-alignment="seat.alignment"
        >
          <img
            v-if="portrait(index)"
            :src="portrait(index) ?? undefined"
            alt=""
            class="size-8 shrink-0 rounded-full object-cover"
          />
          <div class="min-w-0">
            <button
              class="sf-display sf-t-sm block max-w-full truncate text-left"
              type="button"
              @click="openSeatBiography(index)"
            >
              {{ name(index) }}
            </button>
            <p class="sf-t-xs truncate">
              ★ {{ seat.renown }} · Armor {{ seat.armor }} ·
              <img
                v-if="
                  seat.alignment !== 'neutral' &&
                  art.src(`piece-${seat.alignment}`)
                "
                :src="art.src(`piece-${seat.alignment}`) ?? undefined"
                alt=""
                class="inline size-4 object-contain"
              />
              {{ seat.alignment }}
              <span
                v-if="alignmentChanges.includes(index)"
                class="sf-alignment-label"
              >
                · New alignment!</span
              >
            </p>
            <p class="sf-t-xs">
              <span v-if="index < humanCount">Player {{ index + 1 }}</span>
              <span
                v-else-if="journal.cpuDifficulty"
                :title="cpuPersonality(index).description"
                >{{ cpuPersonality(index).name }} ·
                {{ journal.cpuDifficulty }}</span
              >
              <span v-else>CPU · Classic</span>
              {{ cityView.sealed[index] ? '· sealed' : '' }}
            </p>
          </div>
        </div>
      </div>
      <div
        v-if="cityView.awards.length && city.match.phase !== 'done'"
        class="sf-rail shrink-0 flex-wrap text-xs"
        aria-label="Public fame awards"
      >
        <span class="sf-caps">Awards</span>
        <span v-for="award in cityView.awards" :key="award.id">
          {{ award.title }} (+{{ award.renown }}) · {{ award.text }}
        </span>
      </div>
      <template v-if="cityView.psychic.reading">
        <div class="min-h-0 flex-1">
          <superfamous-city-board
            :threats="city.match.threats"
            :overlays="cityView.villain.overlays"
            :scheme="cityView.villain"
            :incident-lane="cityView.villain.incident?.lane"
            :seats="cityView.seats.length"
            :allocations="
              cityView.psychic.read ? (cityView.bids[active] ?? []) : []
            "
            :selected="readMove?.to ?? null"
            :psychic-tokens="cityView.psychic.read?.snapshot"
            :reduced-motion="props.reducedMotion"
            read-only
          />
        </div>
        <footer
          class="sf-tray shrink-0 space-y-1 p-2"
          data-testid="superfamous-psychic-tray"
        >
          <h2 class="sf-display sf-t-sm">Psychic read</h2>
          <template v-if="cityView.psychic.read">
            <p class="sf-caps">
              {{ readSeconds }} seconds · original bid kept on timeout
            </p>
            <p class="sf-t-xs">
              <template v-if="cityView.psychic.read.capstone === 'fateweaver'">
                Read markers: combined rival tokens at the chosen location.
              </template>
              <template v-else>
                Read markers: original sealed tokens of
                {{ name(cityView.psychic.read.target) }}.
              </template>
              Your own bid is shown separately. Rival armor and signatures stay
              hidden.
            </p>
            <div
              v-if="cityView.psychic.read.rivals.length"
              class="flex flex-wrap gap-2 sf-t-xs"
            >
              <span
                v-for="rival in cityView.psychic.read.rivals"
                :key="rival.seat"
              >
                {{ name(rival.seat) }}: {{ rival.tokens }}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-1">
              <label class="sf-t-xs min-w-0 flex-1">
                Move your tokens
                <select
                  v-model="readMove"
                  class="select select-bordered select-sm w-full"
                >
                  <option :value="null">Keep original bid</option>
                  <option
                    v-for="(move, i) in cityView.psychic.read.moves"
                    :key="i"
                    :value="move"
                  >
                    {{ move.tokens }} from {{ sfActivity(move.from).title }} to
                    {{ sfActivity(move.to).title }}
                  </option>
                </select>
              </label>
              <button class="sf-marquee" type="button" @click="submitRead">
                Seal adjustment
              </button>
            </div>
          </template>
          <p v-else class="sf-t-xs">
            Waiting for private adjustments to resolve.
          </p>
        </footer>
      </template>
      <template v-else-if="city.match.phase === 'bid' && active >= 0">
        <div
          v-for="challenge in cityView.relationships.challenges"
          :key="challenge.npc"
          class="sf-rail shrink-0 text-xs"
        >
          {{ challenge.finale ? 'Final showdown · ' : ''
          }}{{ challenge.title }} · {{ sfActivity(challenge.lane).title }} ·
          every {{ challenge.finale ? 'contested ' : '' }}winner +{{
            challenge.level + (city.match.round === 8 ? 1 : 0)
          }}
          Renown
        </div>
        <div class="min-h-0 flex-1">
          <superfamous-city-board
            :threats="city.match.threats"
            :overlays="cityView.villain.overlays"
            :scheme="cityView.villain"
            :incident-lane="cityView.villain.incident?.lane"
            :seats="cityView.seats.length"
            :allocations="allocations"
            :selected="selected"
            :restored-lanes="restoredLanes"
            :reduced-motion="props.reducedMotion"
            @select="selected = $event"
          />
        </div>
        <footer class="sf-tray shrink-0 space-y-1 p-2">
          <p
            v-if="
              cityView.villain.incident &&
              cityView.villain.incident.lane === selected
            "
            class="sf-t-xs"
          >
            {{ cityView.villain.incident?.title }} ·
            {{ cityView.villain.incident?.text }}
          </p>
          <p v-if="selectedThreat" class="sf-t-xs">
            {{ selectedThreat.title }} ·
            {{
              selectedThreat.destroyed
                ? 'Restores next round.'
                : (selectedThreat.effect ?? 'Occupied location.')
            }}
          </p>
          <div class="flex flex-wrap items-center gap-2">
            <span class="sf-caps">{{
              selected ? sfActivity(selected).title : 'Select a location'
            }}</span>
            <button
              class="sf-ghost"
              type="button"
              :disabled="!selected || !currentAllocation"
              @click="change(-1, 0)"
            >
              − token
            </button>
            <button
              class="sf-ghost"
              type="button"
              :disabled="
                !selected ||
                left <= 0 ||
                (!currentAllocation &&
                  allocations.length >= cityView.rules.maxLocations) ||
                (city.match.threats[selected]?.destroyed &&
                  !cityView.seats[active]?.accessOverride)
              "
              @click="change(1, 0)"
            >
              + token
            </button>
            <button
              class="sf-ghost"
              type="button"
              :disabled="!currentAllocation?.armor"
              @click="change(0, -1)"
            >
              − armor
            </button>
            <button
              class="sf-ghost"
              type="button"
              :disabled="!currentAllocation || armorLeft <= 0"
              @click="change(0, 1)"
            >
              + armor
            </button>
            <span class="sf-t-xs"
              >{{ left }} tokens · {{ armorLeft }} armor left ·
              {{ allocations.length }}/{{
                cityView.rules.maxLocations
              }}
              locations</span
            >
            <button
              v-for="power in cityView.bidPowers.filter(
                (option) => option.lane === selected,
              )"
              :key="power.id"
              class="sf-ghost sf-t-xs"
              type="button"
              :title="power.text"
              :disabled="!currentAllocation"
              :aria-pressed="currentAllocation?.signature === power.id"
              @click="markSignature(power.id)"
            >
              {{
                currentAllocation?.signature === power.id ? 'Unmark' : 'Mark'
              }}
              {{ power.title }}
            </button>
            <label
              v-if="cityView.psychic.option || cityView.psychic.capstone"
              class="sf-t-xs"
            >
              Psychic ability
              <select v-model="readMode" class="select select-xs">
                <option :value="null">No read</option>
                <option v-if="cityView.psychic.option" value="ordinary">
                  {{ cityView.psychic.option.title }} ({{
                    cityView.psychic.option.cost
                  }}
                  Credits)
                </option>
                <option
                  v-if="cityView.psychic.capstone"
                  :value="cityView.psychic.capstone.id"
                >
                  {{ cityView.psychic.capstone.title }} ({{
                    cityView.psychic.capstone.cost
                  }}
                  Credits)
                </option>
              </select>
            </label>
            <label
              v-if="readMode === 'ordinary' || readMode === 'checkmate'"
              class="sf-t-xs"
            >
              Rival
              <select v-model="readTarget" class="select select-xs">
                <option :value="null">Choose rival</option>
                <option
                  v-for="(_, i) in cityView.seats"
                  v-show="i !== active"
                  :key="i"
                  :disabled="i === active"
                  :value="i"
                >
                  {{ name(i) }}
                </option>
              </select>
            </label>
            <label v-if="readMode === 'fateweaver'" class="sf-t-xs">
              Location
              <select v-model="readLane" class="select select-xs">
                <option :value="null">Choose location</option>
                <option
                  v-for="lane in cityView.psychic.capstone?.lanes ?? []"
                  :key="lane"
                  :value="lane"
                >
                  {{ sfActivity(lane).title }}
                </option>
              </select>
            </label>
            <button class="sf-marquee ml-auto" type="button" @click="seal">
              Seal bid
            </button>
          </div>
          <div class="flex flex-wrap items-center gap-1">
            <span
              v-for="slot in cityView.signatures[active]"
              :key="slot.tier"
              class="sf-t-xs"
              :class="{ 'opacity-50': !slot.unlocked }"
            >
              {{ slot.borrowed ? 'Borrowed: ' : '' }}{{ slot.title }}
            </span>
            <span
              v-for="stat in SF_DRAFT_STATS"
              :key="stat"
              class="sf-t-xs capitalize"
              >{{ stat }} {{ cityView.seats[active]?.stats[stat] }}</span
            >
            <button
              v-for="option in cityView.powerOptions"
              :key="option.title + option.label"
              class="sf-ghost sf-t-xs"
              type="button"
              :title="option.label"
              @click="act(option.command)"
            >
              {{ option.title }} · {{ option.label }}
            </button>
            <details
              v-if="cityView.gear.length"
              class="relative"
              data-testid="superfamous-support-market"
            >
              <summary class="sf-ghost sf-t-xs cursor-pointer">
                Gadgets · {{ cityView.gear.length }}
              </summary>
              <div
                class="sf-panel absolute bottom-full left-0 z-30 w-64 max-w-[85vw] max-h-[45vh] overflow-y-auto p-2"
                aria-label="Your gadgets"
              >
                <p class="sf-t-xs">
                  Use the ability or redeem the card for armor. Either action
                  consumes it.
                </p>
                <article
                  v-for="id in cityView.gear"
                  :key="id"
                  class="border-t border-current/20 py-1"
                >
                  <p class="sf-display sf-t-sm">{{ gadgetName(id) }}</p>
                  <p class="sf-t-xs">{{ gadgetAbility(id) }}</p>
                  <div class="flex flex-wrap gap-1">
                    <button
                      class="sf-ghost sf-t-xs"
                      type="button"
                      :disabled="
                        !cityView.gadgetOptions.some(
                          (option) => option.id === id,
                        )
                      "
                      @click="act({ type: 'gadget', card: id })"
                    >
                      Use ability
                    </button>
                    <button
                      class="sf-ghost sf-t-xs"
                      type="button"
                      @click="act({ type: 'redeem', card: id })"
                    >
                      Redeem · +{{ gadgetRedemption(id) }} Armor
                    </button>
                  </div>
                </article>
              </div>
            </details>
            <button
              v-if="legacyView?.team && active === 0"
              class="sf-ghost sf-t-xs"
              type="button"
              :title="legacyView.team.text"
              :disabled="
                legacyView.team.points >= 6 ||
                legacyView.teamBudget <=
                  Object.values(investment).reduce(
                    (sum, n) => sum + (n ?? 0),
                    0,
                  )
              "
              @click="investTeam"
            >
              <img
                v-if="rolePortrait(legacyView.team.npc)"
                :src="rolePortrait(legacyView.team.npc) ?? undefined"
                alt=""
                class="inline size-5 rounded-full object-cover"
              />
              <img
                v-if="art.src('role-team')"
                :src="art.src('role-team') ?? undefined"
                alt=""
                class="inline size-4 object-contain"
              />
              {{ legacyView.team.label }} ·
              {{ sfNpc(legacyView.team.npc).alias }}
              {{ legacyView.team.points }}/6 +
            </button>
            <button
              v-for="role in cityView.cast[active]?.roles"
              :key="role.role"
              :title="
                sfRelationshipText(role.npc, role.role, role.level) ??
                'Ability pending implementation'
              "
              class="sf-ghost sf-t-xs"
              type="button"
              @click="invest(role.role)"
            >
              <img
                v-if="rolePortrait(role.npc)"
                :src="rolePortrait(role.npc) ?? undefined"
                alt=""
                class="inline size-5 rounded-full object-cover"
              />
              <img
                v-if="art.src(`role-${role.role}`)"
                :src="art.src(`role-${role.role}`) ?? undefined"
                alt=""
                class="inline size-4 object-contain"
              />
              {{ role.label }} · {{ sfNpc(role.npc).alias }}
              {{ role.points + (investment[role.role] ?? 0) }}/6 +
            </button>
          </div>
        </footer>
      </template>
      <div
        v-else-if="city.match.phase === 'reward'"
        class="sf-city-rewards kr-panes grid-cols-1 grid-rows-[minmax(0,1fr)_minmax(0,2fr)] gap-2 p-2 @[40rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @[40rem]:grid-rows-1"
      >
        <div class="sf-panel kr-pane-scroll min-w-0 p-2">
          <h2 class="sf-display sf-t-lg">The headlines</h2>
          <superfamous-showdown-comics
            :comics="sfShowdownComics(cityView, name)"
          />
          <p
            v-for="lane in clearedLanes"
            :key="lane"
            class="sf-t-xs sf-reveal-note"
            role="status"
          >
            Threat repelled at {{ sfActivity(lane).title }}
          </p>
          <p v-if="cityView.nextRoundBonus" class="sf-t-sm">
            All players receive one extra Action Token next round.
          </p>
          <p
            v-for="receipt in cityView.relationships.receipts"
            :key="receipt.npc + ':' + receipt.seat"
            class="sf-t-xs"
          >
            {{ sfNpc(receipt.npc).alias }} challenge:
            {{ name(receipt.seat) }} +{{ receipt.renown }} Renown
          </p>
          <p v-if="cityView.psychic.readBy.length" class="sf-t-sm">
            Your sealed tokens were read by
            {{ cityView.psychic.readBy.map(name).join(', ') }}.
          </p>
          <div
            v-for="edition in [...cityView.news].reverse()"
            :key="edition.round"
            class="border-t border-current/20 py-2"
          >
            <p class="sf-caps">Edition {{ edition.round }}</p>
            <p
              v-for="result in edition.results"
              :key="result.lane + ':' + result.seat"
              class="sf-t-sm py-1"
            >
              {{ sfNewsHeadline(result, name(result.seat)) }}
            </p>
            <p v-for="lane in edition.destroyed" :key="lane" class="sf-t-sm">
              {{ sfActivity(lane).title }} temporarily destroyed.
            </p>
            <p v-if="!edition.results.length" class="sf-t-sm">
              No appearances this round.
            </p>
          </div>
        </div>
        <div class="sf-panel kr-pane-scroll min-w-0 p-3" aria-live="polite">
          <template v-if="active >= 0 && pending">
            <p class="sf-caps">Player {{ active + 1 }} · your reward</p>
            <h2 class="sf-display sf-t-lg my-2">{{ pending.title }}</h2>
            <img
              v-if="pending.art"
              :src="pending.art"
              alt=""
              class="max-h-[28vh] w-full object-contain"
            />
            <p class="sf-t-sm my-2">{{ pending.text }}</p>
            <div class="grid gap-2">
              <button
                v-for="(option, index) in pending.options"
                :key="index"
                class="sf-ghost text-left"
                type="button"
                @click="act(option.command)"
              >
                {{ option.label }}
              </button>
            </div>
          </template>
          <template v-else>
            <h2 class="sf-display sf-t-lg">The city awaits</h2>
            <p>All rewards resolved.</p>
            <button class="sf-marquee mt-3" type="button" @click="next">
              {{ city.match.round === 8 ? 'Final standings' : 'Next round' }}
            </button>
          </template>
        </div>
      </div>
      <div
        v-else
        class="sf-panel m-2 flex min-h-0 flex-1 flex-col items-center p-3 text-center"
      >
        <h2 class="sf-display sf-t-xl">
          {{
            cityView.finale?.stopped
              ? 'The city is saved!'
              : 'The Grand Villain wins'
          }}
        </h2>
        <p v-if="cityView.finale">
          Contribution {{ cityView.finale.total }}/{{
            cityView.finale.threshold
          }}
        </p>
        <div
          v-if="legacyView?.choices.length"
          class="flex min-h-0 w-full flex-1 flex-col justify-center"
          data-testid="superfamous-legacy-branch"
        >
          <p class="sf-caps">
            Choose the next act · your powers and cast carry forward
          </p>
          <div class="flex flex-wrap justify-center gap-1">
            <button
              v-if="legacyView.teamCandidates.length"
              class="sf-ghost self-center"
              type="button"
              @click="toggleLegacyTeam"
            >
              {{
                showTeam
                  ? 'Back to chapter choices'
                  : 'Recruit a Super Team member'
              }}
            </button>
            <button
              v-if="legacyView.powerCandidates.length"
              class="sf-ghost"
              type="button"
              @click="toggleLegacyPower"
            >
              {{ showPower ? 'Back to chapter choices' : 'Discover a power' }}
            </button>
          </div>
          <KrChoiceHand
            v-if="showPower && legacyView.powerCandidates.length"
            :choices="legacyPowerChoices"
            :deal-key="legacyView.node + '-power'"
            :animate="!props.reducedMotion"
            testid-prefix="superfamous-legacy-power"
            @play="discoverLegacyPower($event.id)"
          />
          <KrChoiceHand
            v-else-if="showTeam && legacyView.teamCandidates.length"
            :choices="teamChoices"
            :deal-key="legacyView.node + '-team'"
            :animate="!props.reducedMotion"
            testid-prefix="superfamous-legacy-team"
            @play="recruitTeam($event.id)"
          />
          <KrChoiceHand
            v-else
            :choices="legacyChoices"
            :deal-key="legacyView.node"
            :animate="!props.reducedMotion"
            testid-prefix="superfamous-legacy-choice"
            @play="chooseChapter($event.id)"
          />
          <p class="sf-t-xs">
            {{ legacyView.interlude?.headline }} ·
            {{ cityView.seats[0]?.renown }} Renown
          </p>
        </div>
        <div v-else class="kr-pane-scroll @container min-h-0 w-full flex-1 p-2">
          <section
            v-if="legacyView?.ending"
            class="sf-panel mb-2 p-2"
            data-testid="superfamous-legacy-ending"
          >
            <h3 class="sf-display sf-t-lg">{{ endingLabel }}</h3>
            <img
              v-if="SF_LEGACY_ENDING_ART[legacyView.ending]"
              :src="SF_LEGACY_ENDING_ART[legacyView.ending]!"
              :alt="endingLabel"
              data-testid="superfamous-legacy-ending-art"
              class="my-2 max-h-48 w-full rounded-lg object-contain"
            />
            <p class="sf-t-sm mb-2">
              {{ SF_LEGACY_ENDING_TEXT[legacyView.ending] }}
            </p>
            <article
              v-for="receipt in legacyView.chapters"
              :key="receipt.node"
              class="flex gap-2 border-t border-current/15 py-2 text-left"
            >
              <img
                v-if="art.formArt(receipt.boss, 1, 'villain').url"
                :src="art.formArt(receipt.boss, 1, 'villain').url!"
                alt=""
                class="aspect-[2/3] w-12 shrink-0 object-cover"
              />
              <div class="min-w-0">
                <h4 class="sf-display">{{ receipt.headline }}</h4>
                <p class="sf-t-xs">{{ receipt.renown }} Renown</p>
                <p
                  v-for="relationship in receipt.relationships"
                  :key="relationship"
                  class="sf-t-xs"
                >
                  {{ relationship }}
                </p>
              </div>
            </article>
          </section>
          <div
            v-if="cityView.awards.length"
            class="sf-panel mb-2 p-2 text-left"
          >
            <h3 class="sf-display">The fame awards</h3>
            <p v-for="award in cityView.awards" :key="award.id" class="sf-t-sm">
              {{ award.title }} ·
              {{
                award.result?.seat != null
                  ? name(award.result.seat) +
                    ' +' +
                    award.result.renown +
                    ' Renown'
                  : 'No unique winner'
              }}
            </p>
          </div>
          <div class="grid gap-2 @2xl:grid-cols-2">
            <article
              v-for="entry in cityView.dossier"
              :key="entry.seat"
              class="sf-panel p-3 text-left"
            >
              <div class="flex gap-3">
                <img
                  v-if="portrait(entry.seat)"
                  :src="portrait(entry.seat)!"
                  alt=""
                  class="aspect-[2/3] w-20 shrink-0 object-cover"
                />
                <div class="min-w-0">
                  <p class="sf-caps">
                    Final dossier · Place {{ entry.placement }}
                  </p>
                  <h3 class="sf-display sf-t-lg">{{ entry.name }}</h3>
                  <p>{{ entry.renown }} Renown · {{ entry.alignment }}</p>
                  <p>
                    Form {{ entry.form }} ·
                    {{ entry.contribution }} contribution
                  </p>
                </div>
              </div>
              <p v-if="entry.awards.length" class="sf-t-sm mt-2">
                Awards:
                {{
                  entry.awards
                    .map((award) => award.title + ' +' + award.renown)
                    .join(' · ')
                }}
              </p>
              <p v-if="entry.biography" class="sf-t-sm mt-2">
                {{ entry.biography }}
              </p>
              <p class="sf-t-sm mt-2">
                {{ entry.won }} activities won · {{ entry.missed }} missed ·
                {{ entry.cleared }} threat tokens cleared
              </p>
              <p class="sf-t-xs mt-1">
                <span
                  v-for="(value, stat) in entry.stats"
                  :key="stat"
                  class="mr-2"
                >
                  {{ stat }} {{ value }}
                </span>
              </p>
              <p class="sf-t-sm mt-2">
                Powers:
                {{ entry.powers.map((power) => power.title).join(', ') }}
              </p>
              <p class="sf-t-sm">
                Cast:
                {{
                  entry.cast
                    .map((role) => role.role + ': ' + role.name)
                    .join(' · ') || 'None'
                }}
              </p>
              <p class="sf-t-sm">
                Gear retained: {{ entry.gear.join(', ') || 'None' }}
              </p>
            </article>
          </div>
        </div>
        <button class="sf-marquee mt-4" type="button" @click="emit('exit')">
          {{ props.legacy ? 'Back to Title' : 'Back to Versus' }}
        </button>
      </div>
    </template>
    <div
      v-if="bioTarget && !cover"
      class="absolute inset-0 z-30 flex items-center justify-center bg-black/80 p-3"
    >
      <section
        class="sf-panel flex max-h-full w-full max-w-2xl flex-col gap-2 p-3"
        role="dialog"
        aria-modal="true"
        aria-label="Character biography"
        @keydown.esc="bioTarget = null"
      >
        <div class="flex items-center justify-between gap-2">
          <h2 class="sf-display sf-t-lg">{{ sfNpc(bioTarget.id).alias }}</h2>
          <button class="sf-ghost" type="button" @click="bioTarget = null">
            Close
          </button>
        </div>
        <div class="kr-pane-scroll flex min-h-0 flex-1 gap-3">
          <img
            v-if="art.formArt(bioTarget.id, bioTarget.form, bioTarget.face).url"
            :src="
              art.formArt(bioTarget.id, bioTarget.form, bioTarget.face).url ??
              undefined
            "
            alt=""
            class="w-1/3 self-start object-contain"
          />
          <div class="min-w-0 flex-1">
            <p class="sf-caps">Form {{ bioTarget.form }}</p>
            <p class="sf-t-sm">
              {{
                sfBiography(bioTarget.id, bioTarget.form, bioTarget.face) ??
                'This evolution biography is not yet authored.'
              }}
            </p>
          </div>
        </div>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, ref, watch } from 'vue'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { useAchievementStore } from '~/stores/achievementStore'
import { sfArchivePage, sfScrapbookPage } from '~/utils/superfamous/scrapbook'
import { sfAchievementCodes } from '~/utils/superfamous/achievementAwards'
import { useQuestStore } from '~/stores/questStore'
import { useSuperfamousLegacyStore } from '~/stores/superfamousLegacyStore'
import KrChoiceHand from '~/components/narrative/kr-choice-hand.vue'
import {
  SF_LEGACY_ENDING_ART,
  SF_LEGACY_ENDING_TEXT,
  SF_LEGACY_NODES,
} from '~/utils/superfamous/legacyRun'
import { SF_AUDIO_KEY } from '~/utils/superfamous/sound'
import {
  SF_CPU_DIFFICULTIES,
  sfCpuPersonality,
  sfLiveOpponentCommand,
} from '~/utils/superfamous/cityCpu'
import { SF_PSYCHIC_READ_SECONDS } from '~/utils/superfamous/psychicRead'
import type { SignaturePowerId } from '~/utils/cometAcademy/specialPowers'
import {
  sfCityCpuCommand,
  sfCityView,
  type SfCityCommand,
  type SfCityGame,
} from '~/utils/superfamous/cityGame'
import {
  SF_DRAFT_STATS,
  SF_DRAFT_STAT_CAP,
  sfDraftBidError,
  type SfDraftAllocation,
} from '~/utils/superfamous/draftMatch'
import type {
  SfDraftRole,
  SfRoleInvestment,
} from '~/utils/superfamous/draftCast'
import {
  SF_GADGET_DECK,
  sfEncounterCard,
} from '~/utils/superfamous/draftContent'
import { sfLastCallCard } from '~/utils/superfamous/lastCall'
import { sfNewsHeadline } from '~/utils/superfamous/cityNews'
import { sfShowdownComics } from '~/utils/superfamous/showdownComics'
import {
  SF_ACTIVITY_BOARD,
  sfActivity,
  type SfActivityId,
} from '~/utils/superfamous/locations'
import {
  SF_CITY_SAVE_KEY,
  sfApplyCityEvent,
  sfCityFromPicks,
  sfNewCitySave,
  sfParseCitySave,
  sfValidateCityDraft,
  type SfCityEvent,
} from '~/utils/superfamous/citySave'
import { sfRelationshipText } from '~/utils/superfamous/cityRelationships'
import { sfNpc } from '~/utils/superfamous/deck'
import { sfTokenArtKey } from '~/utils/superfamous/cardArt'
import { sfBiography } from '~/utils/superfamous/biographies'
import { sfHandCandidates, sfStarterDeal } from '~/utils/superfamous/starter'

const art = useSuperfamousArtStore()
const alignmentChanges = ref<number[]>([])
const restoredLanes = ref<SfActivityId[]>([])
const clearedLanes = computed(
  () =>
    city.value?.match.outcomes
      .filter((lane) => lane.grants.some((grant) => grant.cleared > 0))
      .map((lane) => lane.id) ?? [],
)
const sound = inject(SF_AUDIO_KEY, null)
const props = defineProps<{
  seats: number
  humans: number
  reducedMotion?: boolean
  legacy?: boolean
}>()
const emit = defineEmits<{ exit: [] }>()
const legacyStore = useSuperfamousLegacyStore()
const quests = useQuestStore()
const legacyView = computed(() => (props.legacy ? legacyStore.view : null))
const showTeam = ref(false)
const showPower = ref(false)
const legacyPowerChoices = computed(() =>
  (legacyView.value?.powerCandidates ?? []).map((choice) => ({
    id: choice.identity,
    label: choice.title,
    chip: 'Tier ' + choice.tier,
    image: art.formArt(choice.identity, choice.tier, 'hero').url,
    details: [choice.text, 'Replaces the native signature at this tier.'],
  })),
)
const teamChoices = computed(() =>
  (legacyView.value?.teamCandidates ?? []).map(({ npc, text }) => ({
    id: npc,
    label: sfNpc(npc).alias,
    image: art.formArt(npc, 1, 'hero').url,
    details: [text],
  })),
)
const legacyChoices = computed(() =>
  (legacyView.value?.choices ?? []).map((choice) => ({
    id: choice.id,
    label: choice.title,
    chip: 'Doom ' + choice.pressure,
    hint: 'Next chapter',
    details: [choice.teaser],
    image: art.src(
      choice.id === 'spotlight'
        ? 'location-networking'
        : choice.id === 'underworld'
          ? 'location-last-call'
          : choice.id === 'last-stand'
            ? 'location-patrol'
            : 'location-villain',
    ),
    icon: '★',
  })),
)
const endingLabel = computed(
  () =>
    ({
      'city-lost': 'The city falls',
      'hero-icon': 'Heroic icon',
      'villain-icon': 'Infamous icon',
      'wild-card': 'Wild card',
    })[legacyView.value?.ending ?? 'wild-card'],
)
const journal = ref(
  sfNewCitySave(
    Date.now() % 2147483647,
    props.legacy ? 2 : props.seats,
    props.legacy ? 1 : props.humans,
  ),
)
const hands = computed(() =>
  sfStarterDeal(journal.value.seed, journal.value.seats),
)
const picks = computed(() => journal.value.picks)
const humanCount = computed(() => journal.value.humans)
const seatCount = computed(() => journal.value.seats)
const cpuPersonality = (seat: number) =>
  sfCpuPersonality(journal.value.seed, seat, humanCount.value)
const city = ref<SfCityGame | null>(null)
watch(
  () => city.value?.match.round ?? 0,
  (round) => sound?.setMood(round === 8 ? 'finale' : 'table'),
)
const active = ref(0)
const cover = ref(!props.legacy && props.humans > 1)
const storageWarning = ref('')
const loaded = ref(false)
const allocations = ref<SfDraftAllocation[]>([])
const investment = ref<SfRoleInvestment>({})
const selected = ref<SfActivityId | null>(null)
const readMode = ref<'ordinary' | 'checkmate' | 'fateweaver' | null>(null)
const readTarget = ref<number | null>(null)
const readLane = ref<SfActivityId | null>(null)
const readMove = ref<
  import('~/utils/superfamous/psychicRead').SfReadMove | null
>(null)
const warning = ref('')
const readSeconds = ref(SF_PSYCHIC_READ_SECONDS)
const bioTarget = ref<{
  id: SignaturePowerId
  form: 1 | 2 | 3
  face: 'hero' | 'villain'
} | null>(null)
function openSeatBiography(index: number) {
  const id = cityView.value?.cast[index]?.player
  const player = cityView.value?.seats[index]
  const face = city.value?.powers[index]?.face
  if (id && player && face) bioTarget.value = { id, form: player.form, face }
}
const candidates = computed(() =>
  hands.value[picks.value.length]
    ? sfHandCandidates(hands.value[picks.value.length]!)
    : [],
)
const cityView = computed(() =>
  city.value
    ? sfCityView(
        city.value,
        active.value < 0 || cover.value ? null : active.value,
      )
    : null,
)
// Start only when the private read is visible, not during the hotseat handoff.
const readClockKey = computed(() =>
  cityView.value?.psychic.read && city.value && active.value >= 0
    ? `${journal.value.seed}:${city.value.match.round}:${active.value}`
    : null,
)
watch(
  readClockKey,
  (key, _, onCleanup) => {
    if (!key || !city.value) return
    const round = city.value.match.round
    const seat = active.value
    const deadline = Date.now() + SF_PSYCHIC_READ_SECONDS * 1000
    readSeconds.value = SF_PSYCHIC_READ_SECONDS
    const clock = window.setInterval(() => {
      readSeconds.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      if (readSeconds.value > 0) return
      window.clearInterval(clock)
      if (readClockKey.value !== key) return
      if (apply({ type: 'read-timeout', round, seat })) {
        readMove.value = null
        seekRead()
      }
    }, 250)
    onCleanup(() => window.clearInterval(clock))
  },
  { immediate: true },
)
const selectedThreat = computed(() =>
  cityView.value?.villain.overlays.find((item) => item.lane === selected.value),
)
const currentAllocation = computed(() =>
  allocations.value.find((entry) => entry.id === selected.value),
)
const left = computed(
  () =>
    (cityView.value?.tokens ?? 0) -
    allocations.value.reduce((sum, entry) => sum + entry.tokens, 0),
)
const armorLeft = computed(
  () =>
    (cityView.value?.seats[active.value]?.armor ?? 0) -
    allocations.value.reduce((sum, entry) => sum + entry.armor, 0),
)
const gadgetRedemption = (id: string) =>
  SF_GADGET_DECK.find((card) => card.id === id)?.redemption ?? 0
const gadgetName = (id: string) =>
  SF_GADGET_DECK.find((card) => card.id === id)?.title ?? id
const gadgetAbility = (id: string) =>
  SF_GADGET_DECK.find((card) => card.id === id)?.ability ??
  'Ability unavailable.'
function name(index: number) {
  const id = cityView.value?.cast[index]?.player
  return id ? sfNpc(id).alias : 'Player ' + (index + 1)
}
function portrait(index: number) {
  const id = cityView.value?.cast[index]?.player
  const seat = cityView.value?.seats[index]
  return id && seat
    ? art.formArt(id, seat.form, city.value?.powers[index]?.face ?? 'hero').url
    : null
}
function rolePortrait(id: SignaturePowerId) {
  return art.src(sfTokenArtKey(id)) ?? sfNpc(id).roles[0]?.art ?? null
}
watch(
  () =>
    cityView.value?.cast
      .flatMap((seat) => seat.roles.map((role) => role.npc))
      .concat(legacyView.value?.team ? [legacyView.value.team.npc] : []) ?? [],
  (identities) => art.loadTokens(identities),
  { immediate: true },
)
function pass(index: number) {
  bioTarget.value = null
  active.value = index
  readMode.value = null
  readTarget.value = null
  readLane.value = null
  readMove.value = null
  cover.value = humanCount.value > 1 && index >= 0
  warning.value = ''
}
function pick(id: SignaturePowerId) {
  if (
    !candidates.value.includes(id) ||
    storageWarning.value.includes('not been overwritten')
  )
    return
  if (props.legacy) {
    if (!legacyStore.start(journal.value.seed, id)) return
    journal.value.picks = [id]
    city.value = legacyStore.snapshot()
    pass(0)
    return
  }
  picks.value.push(id)
  if (picks.value.length < humanCount.value) {
    pass(picks.value.length)
    save()
    return
  }
  city.value = sfCityFromPicks(journal.value)
  pass(0)
  save()
}
function change(tokens: number, armor: number) {
  if (!city.value || !selected.value || active.value < 0) return
  const id = selected.value
  const entry = currentAllocation.value ?? { id, tokens: 0, armor: 0 }
  const next = {
    ...entry,
    id,
    tokens: entry.tokens + tokens,
    armor: entry.armor + armor,
  }
  if (next.tokens < 0 || next.armor < 0) return
  const proposed = allocations.value.filter((item) => item.id !== id)
  if (next.tokens > 0) proposed.push(next)
  const error = sfDraftBidError(
    city.value.match,
    active.value,
    proposed,
    investment.value,
  )
  if (error) {
    warning.value = error
    return
  }
  allocations.value = proposed
  warning.value = ''
  // Local hotseat opponents can hear the same device; never leak private allocations.
  if (humanCount.value === 1) sound?.play(armor ? 'plot-armor' : 'token-place')
}
function markSignature(id: NonNullable<SfDraftAllocation['signature']>) {
  if (!city.value || active.value < 0 || !currentAllocation.value) return
  const target = currentAllocation.value.id
  const wasMarked = currentAllocation.value.signature === id
  const proposed = allocations.value.map(({ signature: _signature, ...bid }) =>
    !wasMarked && bid.id === target ? { ...bid, signature: id } : bid,
  )
  const error = sfDraftBidError(
    city.value.match,
    active.value,
    proposed,
    investment.value,
  )
  if (error) {
    warning.value = error
    return
  }
  allocations.value = proposed
  warning.value = ''
}
function investTeam() {
  if (
    !legacyView.value?.team ||
    legacyView.value.teamBudget <=
      Object.values(investment.value).reduce((sum, n) => sum + (n ?? 0), 0)
  )
    return
  if (legacyStore.apply({ type: 'team-invest' })) {
    city.value = legacyStore.snapshot()
    save()
  }
}
function toggleLegacyTeam() {
  showTeam.value = !showTeam.value
  showPower.value = false
}
function toggleLegacyPower() {
  showPower.value = !showPower.value
  showTeam.value = false
}
function discoverLegacyPower(id: string) {
  const choice = legacyView.value?.powerCandidates.find(
    (entry) => entry.identity === id,
  )
  if (!choice) return
  if (
    legacyStore.apply({
      type: 'power-discover',
      identity: choice.identity,
      tier: choice.tier,
    })
  ) {
    city.value = legacyStore.snapshot()
    showPower.value = false
  }
}
function recruitTeam(id: string) {
  if (legacyStore.apply({ type: 'team-recruit', npc: id })) {
    city.value = legacyStore.snapshot()
    showTeam.value = false
  }
}
function invest(role: SfDraftRole) {
  if (!city.value || active.value < 0) return
  const proposed = {
    ...investment.value,
    [role]: (investment.value[role] ?? 0) + 1,
  }
  const error =
    (legacyView.value?.team &&
    Object.values(proposed).reduce((sum, n) => sum + (n ?? 0), 0) >
      legacyView.value.teamBudget
      ? 'Not enough Rizz after team investment.'
      : null) ??
    sfDraftBidError(city.value.match, active.value, allocations.value, proposed)
  if (error) {
    investment.value = {}
    warning.value = error + ' Pending investments cleared.'
    return
  }
  investment.value = proposed
  warning.value = ''
}
function cpu(seat: number) {
  if (!city.value) return
  for (let i = 0; i < 40; i += 1) {
    const view = sfCityView(city.value, seat)
    const optional =
      view.phase === 'bid' &&
      !journal.value.cpuDifficulty &&
      (view.seats[seat]!.armor < 3 || view.seats[seat]!.credits > 2)
        ? view.powerOptions.find(
            (option) =>
              option.command.power === 'invisibility' ||
              (option.command.power === 'salamander' &&
                view.powerFace === 'hero'),
          )?.command
        : undefined
    let cmd =
      optional ??
      (journal.value.cpuDifficulty
        ? sfLiveOpponentCommand(
            view,
            seat,
            cpuPersonality(seat).id,
            journal.value.cpuDifficulty,
          )
        : sfCityCpuCommand(view, seat))
    if (!cmd) return
    if (
      !journal.value.cpuDifficulty &&
      cmd.type === 'seal' &&
      view.psychic.option &&
      cmd.readPower === undefined &&
      !cmd.allocations.some((bid) => bid.signature) &&
      view.seats[seat]!.credits >= view.psychic.option.cost + 1
    )
      cmd = { ...cmd, readTarget: (seat + 1) % view.seats.length }
    if (!apply({ type: 'command', seat, command: cmd })) {
      warning.value = 'A CPU decision could not resolve.'
      return
    }
  }
  warning.value = 'CPU decision limit reached.'
}
function seekReward() {
  if (!city.value) return
  const index = city.value.match.seats.findIndex(
    (_, seat) =>
      seat < humanCount.value &&
      sfCityCpuCommand(sfCityView(city.value!, seat), seat) !== null,
  )
  if (index !== active.value) pass(index)
  if (index < 0)
    for (let seat = humanCount.value; seat < seatCount.value; seat += 1)
      cpu(seat)
}
function seal() {
  if (!city.value || active.value < 0) return
  if (
    ((readMode.value === 'ordinary' || readMode.value === 'checkmate') &&
      readTarget.value === null) ||
    (readMode.value === 'fateweaver' && readLane.value === null)
  ) {
    warning.value = 'Choose a target for the psychic ability.'
    return
  }
  if (
    !apply({
      type: 'command',
      seat: active.value,
      command: {
        type: 'seal',
        allocations: allocations.value,
        investment: investment.value,
        ...(readMode.value === 'ordinary' && readTarget.value !== null
          ? { readTarget: readTarget.value }
          : readMode.value === 'checkmate' && readTarget.value !== null
            ? { readPower: 'checkmate', readTarget: readTarget.value }
            : readMode.value === 'fateweaver' && readLane.value !== null
              ? { readPower: 'fateweaver', readLane: readLane.value }
              : {}),
      },
    })
  ) {
    warning.value = 'This bid is invalid.'
    return
  }
  allocations.value = []
  investment.value = {}
  selected.value = null
  const next = city.value.match.bids.findIndex(
    (bid, seat) => seat < humanCount.value && bid === null,
  )
  if (next >= 0) {
    pass(next)
    return
  }
  for (let seat = humanCount.value; seat < seatCount.value; seat += 1) cpu(seat)
  if (!apply({ type: 'resolve' })) {
    warning.value = 'Not all bids are sealed.'
    return
  }
  active.value = -1
  if (city.value.psychic.snapshot && !city.value.psychic.applied) seekRead()
  else seekReward()
}
function seekRead() {
  if (!city.value) return
  const index = city.value.match.seats.findIndex(
    (_, seat) =>
      seat < humanCount.value &&
      sfCityView(city.value!, seat).psychic.read !== null,
  )
  if (index >= 0) {
    pass(index)
    return
  }
  for (let seat = humanCount.value; seat < seatCount.value; seat++) cpu(seat)
  if (!apply({ type: 'resolve' })) {
    warning.value = 'Psychic adjustments are pending.'
    return
  }
  active.value = -1
  seekReward()
}
function submitRead() {
  if (!city.value || active.value < 0) return
  if (
    !apply({
      type: 'command',
      seat: active.value,
      command: { type: 'read-adjust', move: readMove.value },
    })
  ) {
    warning.value = 'Invalid psychic adjustment.'
    return
  }
  readMove.value = null
  seekRead()
}
function act(command: SfCityCommand) {
  if (!city.value || active.value < 0) return
  if (!apply({ type: 'command', seat: active.value, command })) {
    warning.value = 'That choice is unavailable.'
    return
  }
  warning.value = ''
  if (city.value.match.phase === 'bid' && command.type === 'power') {
    const error = sfDraftBidError(
      city.value.match,
      active.value,
      allocations.value,
      investment.value,
    )
    if (error) {
      allocations.value = []
      investment.value = {}
      warning.value = 'Power activated; reallocate your bid.'
    }
  }
  if (city.value.match.phase === 'reward') seekReward()
}
function next() {
  if (!city.value) return
  if (!apply({ type: 'advance' })) {
    warning.value = 'There are unresolved rewards.'
    return
  }
  if (city.value.match.phase === 'bid') pass(0)
}
function save() {
  if (storageWarning.value.includes('not been overwritten')) return
  const draft = sfValidateCityDraft(
    {
      round: city.value?.match.round,
      seat: active.value,
      allocations: allocations.value,
      investment: investment.value,
      selected: selected.value,
      readMode: readMode.value,
      readTarget: readTarget.value,
      readLane: readLane.value,
    },
    city.value,
    humanCount.value,
  )
  if (props.legacy) {
    legacyStore.saveDraft(draft ? JSON.parse(JSON.stringify(draft)) : null)
    storageWarning.value = legacyStore.warning
    return
  }
  if (
    draft &&
    (draft.allocations.length ||
      Object.keys(draft.investment).length ||
      draft.selected ||
      draft.readMode)
  )
    journal.value.draft = draft
  else delete journal.value.draft
  try {
    localStorage.setItem(SF_CITY_SAVE_KEY, JSON.stringify(journal.value))
    storageWarning.value = ''
  } catch {
    storageWarning.value = 'City progress could not be saved on this device.'
  }
}
watch(
  [allocations, investment, selected, readMode, readTarget, readLane],
  () => {
    if (loaded.value) save()
  },
  { deep: true },
)
function apply(event: SfCityEvent): boolean {
  if (!city.value) return false
  const beforePressure = city.value.villain.pressure
  const beforePhase = city.value.match.phase
  const beforeAlignment = city.value.match.seats.map((seat) => seat.alignment)
  const beforeDestroyed = SF_ACTIVITY_BOARD.filter(
    ({ id }) => city.value!.match.threats[id].destroyed,
  ).map(({ id }) => id)
  if (props.legacy) {
    if (!legacyStore.apply(JSON.parse(JSON.stringify(event)))) return false
    city.value = legacyStore.snapshot()
    if (!city.value) return false
  } else if (!sfApplyCityEvent(city.value, event)) return false
  if (event.type === 'advance') {
    alignmentChanges.value = city.value.match.seats.flatMap((seat, index) =>
      seat.alignment !== beforeAlignment[index] ? [index] : [],
    )
    if (alignmentChanges.value.length) sound?.play('headline')
  }
  if (event.type === 'resolve' && beforePhase !== city.value.match.phase)
    restoredLanes.value = beforeDestroyed.filter(
      (id) => !city.value!.match.threats[id].destroyed,
    )
  if (event.type === 'resolve' && beforePhase !== city.value.match.phase) {
    sound?.play(
      city.value.villain.pressure > beforePressure ? 'doom' : 'reveal',
    )
    if (city.value.match.outcomes.some((lane) => lane.contested))
      sound?.play('showdown-hit')
  } else if (event.type === 'command' && event.seat < humanCount.value) {
    const command = event.command
    if (command.type === 'seal') sound?.play('bid-seal')
    else if (humanCount.value === 1) {
      if (command.type === 'recruit' && command.npc)
        sound?.play('npc-recruited')
      else if (command.type === 'signature-borrow')
        sound?.play('power-discovered')
    }
  }

  if (!props.legacy)
    journal.value.events.push(JSON.parse(JSON.stringify(event)) as SfCityEvent)
  save()
  // Only accepted live actions count, never replay or CPU commands.
  if (event.type === 'command' && event.seat === 0) {
    if (event.command.type === 'seal')
      quests.record('superfamous', 'bid-sealed')
    if (event.command.type === 'recruit' && event.command.npc)
      quests.record('superfamous', 'npc-recruited')
  }
  if (event.type === 'advance') {
    quests.record('superfamous', 'round-completed')
    if (city.value.match.phase === 'done') {
      quests.record('superfamous', 'act-completed')
      if (city.value.finale?.stopped)
        quests.record('superfamous', 'villain-stopped')
      if (props.legacy && legacyView.value?.ending)
        quests.record('superfamous', 'career-completed')
    }
  }
  if (event.type === 'advance' && city.value.match.phase === 'done') {
    const seed = props.legacy ? legacyStore.journal?.seed : journal.value.seed
    if (
      seed !== undefined &&
      !sfArchivePage(
        sfScrapbookPage(
          city.value,
          seed,
          props.legacy ? legacyView.value : null,
        ),
      )
    )
      storageWarning.value =
        'Career finished, but its scrapbook page could not be saved.'
  }
  const codes = sfAchievementCodes(
    city.value,
    event,
    beforePhase,
    Boolean(props.legacy),
    Boolean(legacyView.value?.ending),
  )
  if (codes.length) {
    const achievements = useAchievementStore()
    for (const code of codes)
      void achievements.rewardAchievementByCode(code).catch(() => undefined)
  }
  return true
}
function leave() {
  if (
    picks.value.length &&
    !storageWarning.value.includes('not been overwritten')
  )
    save()
  emit('exit')
}
function chooseChapter(id: string) {
  showTeam.value = false
  showPower.value = false
  const node = SF_LEGACY_NODES.find((entry) => entry.id === id)
  if (
    !props.legacy ||
    !node ||
    !legacyStore.apply({ type: 'chapter', node: node.id })
  )
    return
  city.value = legacyStore.snapshot()
  alignmentChanges.value = []
  restoredLanes.value = []
  allocations.value = []
  investment.value = {}
  selected.value = null
  pass(0)
  storageWarning.value = legacyStore.warning
}
function reset() {
  if (
    !window.confirm(
      props.legacy
        ? 'Start a new Legacy career? Your previous career will be replaced.'
        : 'Start a new city match? Your previous city progress will be replaced.',
    )
  )
    return
  if (props.legacy && !legacyStore.reset(true)) return
  journal.value = sfNewCitySave(
    Date.now() % 2147483647,
    props.legacy ? 2 : props.seats,
    props.legacy ? 1 : props.humans,
  )
  city.value = null
  alignmentChanges.value = []
  restoredLanes.value = []
  allocations.value = []
  investment.value = {}
  selected.value = null
  pass(0)
  storageWarning.value = ''
  save()
}
onMounted(() => {
  art.load('board')
  art.load('forms')
  art.load('cards')
  try {
    const raw = props.legacy ? null : localStorage.getItem(SF_CITY_SAVE_KEY)
    if (props.legacy) legacyStore.load(true)
    const restored = sfParseCitySave(raw)
    if (restored || (props.legacy && legacyStore.journal)) {
      if (props.legacy && legacyStore.journal) {
        journal.value = sfNewCitySave(legacyStore.journal.seed, 2, 1)
        journal.value.picks = [legacyStore.journal.hero]
        city.value = legacyStore.snapshot()
      } else if (restored) {
        journal.value = restored.save
        city.value = restored.game
      }
      const draft = props.legacy
        ? legacyStore.journal?.draft
        : restored?.save.draft
      if (!city.value) pass(picks.value.length)
      else if (city.value.psychic.snapshot && !city.value.psychic.applied)
        seekRead()
      else if (city.value.match.phase === 'bid') {
        const nextSeat = city.value.match.bids.findIndex(
          (bid, seat) => seat < humanCount.value && bid === null,
        )
        if (nextSeat >= 0) {
          pass(nextSeat)
          if (draft?.seat === nextSeat) {
            allocations.value = draft.allocations
            investment.value = draft.investment
            selected.value = draft.selected
            readMode.value = draft.readMode
            readTarget.value = draft.readTarget
            readLane.value = draft.readLane
          }
        } else {
          for (let seat = humanCount.value; seat < seatCount.value; seat += 1)
            cpu(seat)
          if (apply({ type: 'resolve' })) {
            active.value = -1
            if (city.value.psychic.snapshot && !city.value.psychic.applied)
              seekRead()
            else seekReward()
          }
        }
      } else if (city.value.match.phase === 'reward') {
        active.value = -1
        seekReward()
      } else pass(-1)
    } else if (props.legacy && legacyStore.unreadable) {
      storageWarning.value =
        'Legacy save could not be replayed. It has not been overwritten.'
    } else if (raw)
      storageWarning.value =
        'City save could not be replayed. It has not been overwritten. Start a new match only if you choose.'
  } catch {
    storageWarning.value = 'City storage is unavailable.'
  }
  loaded.value = true
})
type Option = { label: string; command: SfCityCommand }
type Pending = {
  title: string
  text: string
  art?: string | null
  options: Option[]
}
const pending = computed<Pending | null>(() => {
  const view = cityView.value
  const seat = view?.seats[active.value]
  if (!view || !seat) return null
  const visit = view.lastCall[0]
  if (visit) {
    const card = sfLastCallCard(visit.card)
    return {
      title: card.title,
      text: card.text + ' ' + card.result,
      art: art.src('card-last-call-front'),
      options: [
        {
          label: 'Accept',
          command: { type: 'last-call', card: card.id, accepted: true },
        },
        {
          label: 'Decline',
          command: { type: 'last-call', card: card.id, accepted: false },
        },
      ],
    }
  }
  if (view.training)
    return {
      title: 'Training Montage',
      art: art.src('card-power-front'),
      text: 'Choose an attribute to improve at the end of the round.',
      options: SF_DRAFT_STATS.filter(
        (stat) =>
          seat.stats[stat] + (view.upgrades[stat] ?? 0) < SF_DRAFT_STAT_CAP,
      ).map((stat) => ({ label: stat, command: { type: 'training', stat } })),
    }
  const reward = view.rewards[0]
  if (!reward) {
    if (!view.powerOptions.length && view.relationships.options.length)
      return {
        title: 'Your relationships',
        art: art.src('card-npc-front'),
        text: 'Use an eligible relationship ability or continue to the next round.',
        options: [
          ...view.relationships.options.map((option) => ({
            label: option.label + ' · ' + option.title + ': ' + option.text,
            command: option.command,
          })),
          {
            label: 'Continue without using a relationship',
            command: { type: 'relationship-pass' },
          },
        ],
      }
    if (!view.powerOptions.length) {
      if (!view.gadgetOptions.length) return null
      return {
        title: 'Gadgets',
        art: art.src('card-gear-front'),
        text: 'Use a gadget once, or retain it for a future round or Armor redemption.',
        options: [
          ...view.gadgetOptions.map((option) => ({
            label: option.title + ' · ' + option.ability,
            command: option.command,
          })),
          { label: 'Keep gadgets for later', command: { type: 'gadget-pass' } },
        ],
      }
    }
    return {
      title: 'Signature power',
      art: art.src('card-power-front'),
      text: 'Use an eligible power from this round, or keep it for later.',
      options: [
        ...view.powerOptions.map((option) => ({
          label: option.title + ' · ' + option.label,
          command: option.command,
        })),
        { label: 'Keep power for later', command: { type: 'power-pass' } },
      ],
    }
  }
  if (reward.kind === 'villain')
    return {
      title: 'Fight the Villain',
      text: 'Foil their scheme or take it over for yourself.',
      art:
        art.formArt(view.villain.boss, 3, 'villain').url ??
        view.villain.art ??
        art.src('card-scheme-front'),
      options: [
        {
          label: 'Foil · heroic',
          command: { type: 'villain', rewardId: reward.id, choice: 'foil' },
        },
        {
          label: 'Hijack · villainous',
          command: { type: 'villain', rewardId: reward.id, choice: 'hijack' },
        },
      ],
    }
  if (reward.kind === 'signature') {
    const choices =
      view.discoveries.find((entry) => entry.rewardId === reward.id)?.choices ??
      []
    return {
      title: 'Signature discovery',
      art: art.src('card-power-front'),
      text: 'Borrow an uncast character’s signature at an unlocked tier. It replaces your native power of that tier after this round. Each tier can be replaced once.',
      options: [
        ...choices.map((choice) => ({
          label:
            'Tier ' +
            choice.tier +
            ' · ' +
            choice.title +
            ' (' +
            choice.source +
            ') · ' +
            choice.text,
          command: {
            type: 'signature-borrow' as const,
            rewardId: reward.id,
            identity: choice.identity,
            tier: choice.tier,
          },
        })),
        {
          label: 'Take the printed fallback instead',
          command: { type: 'signature-fallback', rewardId: reward.id },
        },
      ],
    }
  }
  if (reward.kind === 'npc' || reward.kind === 'recruit') {
    const offer = view.recruitment.find((item) => item.rewardId === reward.id)
    const options: Option[] = (offer?.cards ?? []).flatMap(
      ({ npc, roles, romance }) =>
        roles.map((role) => ({
          label:
            sfNpc(npc).alias +
            ' · ' +
            role +
            ' · ' +
            (sfRelationshipText(
              npc,
              role,
              1,
              city.value?.relationships.finalShowdown,
            ) ?? 'Ability pending implementation') +
            (role === 'love' && romance
              ? ' Both are open to this: ' + romance
              : ''),
          command: { type: 'recruit', rewardId: reward.id, npc, role },
        })),
    )
    options.push({
      label: 'Decline',
      command: { type: 'recruit', rewardId: reward.id, npc: null, role: null },
    })
    return {
      title: 'Meet the cast',
      art: art.src('card-npc-front'),
      text: 'Recruit one available character into an open compatible role.',
      options,
    }
  }
  const offer = view.offers.find((item) => item.rewardId === reward.id)
  if (offer?.family === 'gear') {
    const card = SF_GADGET_DECK.find((entry) => entry.id === offer.card)
    return {
      title: card?.title ?? 'Gadget',
      art: art.src('card-gear-front'),
      text:
        (card?.text ?? '') +
        ' ' +
        (card?.ability ?? '') +
        ' Alternatively, redeem for ' +
        (card?.redemption ?? 1) +
        ' Plot Armor before a future bid.',
      options: [
        {
          label: 'Keep gadget',
          command: { type: 'gear', rewardId: reward.id },
        },
      ],
    }
  }
  if (offer) {
    const card = sfEncounterCard(offer.family, offer.card, view.edition)
    if (card)
      return {
        title: card.title,
        text: card.text,
        art:
          card.art ??
          art.src(
            offer.family === 'patrol'
              ? 'card-patrol-front'
              : 'card-unknown-front',
          ),
        options: card.choices.map((choice, i) => ({
          label:
            (view.edition >= 7 ? (i === 0 ? 'Heroic · ' : 'Ruthless · ') : '') +
            choice.text,
          command: {
            type: 'encounter',
            rewardId: reward.id,
            option: i as 0 | 1,
          },
        })),
      }
  }
  return null
})
</script>

<style scoped>
.sf-seat[data-alignment='hero'] {
  border-color: #f6d57b;
}
.sf-seat[data-alignment='villain'] {
  border-color: #c28cff;
}
.sf-alignment-label {
  font-weight: 800;
}
.sf-alignment-flip,
.sf-reveal-note {
  animation: sf-reveal-flash 420ms ease-out;
}
@keyframes sf-reveal-flash {
  from {
    outline: 2px solid #ffe6a6;
  }
  to {
    outline: 2px solid transparent;
  }
}
[data-reduced-motion='true'] :is(.sf-alignment-flip, .sf-reveal-note) {
  animation: none;
}
@media (prefers-reduced-motion: reduce) {
  .sf-alignment-flip,
  .sf-reveal-note {
    animation: none;
  }
}
.sf-city-rewards :is(.sf-marquee, .sf-ghost) {
  max-width: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
}
</style>
