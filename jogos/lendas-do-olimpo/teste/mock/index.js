// Mock simples da API do Minecraft para testar o script fora do jogo.
export const LOG = [];
const signal = (name) => { const subs = []; return { subs, subscribe(f) { subs.push(f); return f; }, unsubscribe() {}, fire(ev) { for (const f of subs) f(ev); } }; };
const evs = (names) => Object.fromEntries(names.map((n) => [n, signal(n)]));
export const EquipmentSlot = { Mainhand: 'Mainhand', Offhand: 'Offhand', Head: 'Head', Chest: 'Chest', Legs: 'Legs', Feet: 'Feet' };
export const GameMode = { Adventure: 'Adventure', Creative: 'Creative', Spectator: 'Spectator', Survival: 'Survival' };
export const Difficulty = { Peaceful: 'Peaceful', Easy: 'Easy', Normal: 'Normal', Hard: 'Hard' };
export const WeatherType = { Clear: 'Clear', Rain: 'Rain', Thunder: 'Thunder' };
export const InputButton = { Jump: 'Jump', Sneak: 'Sneak' };
export const EntitySwingSource = { Attack: 'Attack', Build: 'Build', DropItem: 'DropItem', Event: 'Event', Interact: 'Interact', Mine: 'Mine', None: 'None' };
export const ButtonState = { Pressed: 'Pressed', Released: 'Released' };
export const ItemLockMode = { inventory: 'inventory', none: 'none', slot: 'slot' };
export const StructureSaveMode = { Memory: 'Memory', World: 'World' };
export const InputPermissionCategory = { Movement: 2 };
export const EntityDamageCause = new Proxy({}, { get: (_, k) => String(k) });
export const BlockPermutation = { resolve: (id, st) => ({ id, st }) };
export class BlockVolume { constructor(from, to) { this.from = from; this.to = to; } }
export class MolangVariableMap { constructor() { this.v = {}; } setVector3(k, v) { this.v[k] = { ...v }; } setFloat(k, f) { this.v[k] = f; } setColorRGB(k, c) { this.v[k] = c; } setColorRGBA(k, c) { this.v[k] = c; } setSpeedAndDirection(k, s, d) { this.v[k] = { s, d }; } }
const COMIDA = /(bread|beef|porkchop|apple|carrot|potato|chicken|mutton|cod|salmon|cookie|melon_slice|stew)/;
export class ItemStack { constructor(t, a = 1) { this.typeId = t; this.amount = a; this.localizationKey = 'item.' + t.replace('minecraft:', '') + '.name'; this.lockMode = 'none'; this.keepOnDeath = false; this.nameTag = undefined; } setLore(l) { this.lore = l; } getComponent(c) { if (c === 'minecraft:enchantable') return this.ench ??= { lista: [], getEnchantments() { return [...this.lista]; }, addEnchantments(l) { this.lista.push(...l); } }; if (c === 'minecraft:durability') return this.dur ??= { damage: 0, maxDurability: 10 }; if (c === 'minecraft:food' && COMIDA.test(this.typeId)) return { canAlwaysEat: false }; } }
ItemStack.prototype.getDynamicProperty = function (k) { return (this.dyn ??= {})[k]; };
ItemStack.prototype.setDynamicProperty = function (k, v) { (this.dyn ??= {})[k] = v; };
ItemStack.prototype.getDynamicPropertyIds = function () { return Object.keys(this.dyn ?? {}); };
ItemStack.prototype.getLore = function () { return this.lore ?? []; };
ItemStack.prototype.clone = function () { const c = new ItemStack(this.typeId, this.amount); c.lockMode = this.lockMode; c.keepOnDeath = this.keepOnDeath; c.nameTag = this.nameTag; c.lore = this.lore ? [...this.lore] : undefined; c.dyn = { ...(this.dyn ?? {}) }; if (this.ench) c.getComponent('minecraft:enchantable').lista.push(...this.ench.lista); return c; };
/** um inventário de n espaços (como o de um baú ou de uma entidade) */
export function caixa(n) { const it = new Array(n).fill(undefined); return { itens: it, size: n, getItem: (i) => it[i], setItem: (i, x) => { it[i] = x; },
  addItem: (x0) => { const x = x0.clone(); for (let i = 0; i < n; i++) { const y = it[i]; if (y && y.typeId === x.typeId && !y.nameTag && !x.nameTag && y.amount < 64) { const m = Math.min(64 - y.amount, x.amount); y.amount += m; x.amount -= m; if (!x.amount) return undefined; } } const i = it.findIndex((y) => !y); if (i < 0) return x; it[i] = x; return undefined; },
  get emptySlotsCount() { return it.filter((x) => !x).length; } }; }
let timers = []; let cur = 0;
export const system = {
  get currentTick() { return cur; },
  beforeEvents: evs(['startup']), afterEvents: evs([]),
  run(f) { timers.push({ at: cur, f, every: 0, id: Math.random() }); },
  runTimeout(f, t = 1) { const id = Math.random(); timers.push({ at: cur + t, f, every: 0, id }); return id; },
  runInterval(f, t = 1) { const id = Math.random(); timers.push({ at: cur + t, f, every: t, id }); return id; },
  clearRun(id) { timers = timers.filter((x) => x.id !== id); },
  runJob(gen) { const id = Math.random(); const t = { at: cur + 1, every: 1, id, f: () => { for (let i = 0; i < 40; i++) { if (gen.next().done) { timers = timers.filter((x) => x !== t); return; } } } }; timers.push(t); return id; },
};
export function advance(n) { for (let i = 0; i < n; i++) { cur++; const due = timers.filter((x) => x.at <= cur); for (const d of due) { if (d.every) d.at += d.every; else timers = timers.filter((x) => x !== d); d.f(); } } }
// blocos: mundo plano, chão em y=64
export const BLOCKS = new Map();
export const BAUS = new Map();
function bau(k) { if (!BAUS.has(k)) { const it = new Array(27).fill(undefined); BAUS.set(k, { itens: it, size: 27, getItem: (i) => it[i], setItem: (i, x) => { it[i] = x; }, clearAll: () => { it.fill(undefined); LOG.push(['bau_limpo', k]); }, addItem: (x) => { const i = it.findIndex((y) => !y); if (i < 0) return x; it[i] = x; }, get emptySlotsCount() { return it.filter((x) => !x).length; } }); } return BAUS.get(k); }
export const TOPO = { n: 0 };
const bkey = (l) => `${Math.floor(l.x)},${Math.floor(l.y)},${Math.floor(l.z)}`;
function block(dim, l) { const x = Math.floor(l.x), y = Math.floor(l.y), z = Math.floor(l.z); const id = BLOCKS.get(`${x},${y},${z}`) ?? (y <= 64 ? 'minecraft:grass_block' : 'minecraft:air');
  return { x, y, z, location: { x, y, z }, typeId: id, isAir: id === 'minecraft:air', isLiquid: /lava|water/.test(id), dimension: dim, below: () => block(dim, { x, y: y - 1, z }), above: () => block(dim, { x, y: y + 1, z }), permutation: { id }, setPermutation: (pp) => { BLOCKS.set(`${x},${y},${z}`, pp.id); LOG.push(['bloco', pp.id, x, y, z]); }, setType: (t) => { BLOCKS.set(`${x},${y},${z}`, t); LOG.push(['bloco', t, x, y, z]); }, center: () => ({ x: x + 0.5, y: y + 0.5, z: z + 0.5 }), getComponent: (c) => (c === 'minecraft:inventory' && /chest|barrel/.test(BLOCKS.get(`${x},${y},${z}`) ?? '') ? { container: bau(`${x},${y},${z}`) } : undefined) }; }
export const ENTS = [];
let nid = 1;
export class Entity {
  constructor(typeId, loc, dim) { this.typeId = typeId; this.location = { ...loc }; this.dimension = dim; this.id = String(nid++); this.tags = new Set(); this.props = {}; this.dyn = {}; this.isValid = true; this.effects = []; this.hp = { currentValue: 20, effectiveMax: 20, setCurrentValue(v) { this.currentValue = v; } }; this.isOnGround = true; this.isSneaking = false; this.isFalling = false; this.isInWater = false; this.isSwimming = false; this.isGliding = false; this.nameTag = ''; }
  addTag(t) { this.tags.add(t); LOG.push(['tag+', this.typeId, t]); return true; } hasTag(t) { return this.tags.has(t); } removeTag(t) { LOG.push(['tag-', this.typeId, t]); return this.tags.delete(t); } getTags() { return [...this.tags]; }
  triggerEvent(ev) { LOG.push(['evento', this.typeId, ev]); if (this.comps) { if (ev === 'olimpo:voar') this.comps.add('minecraft:can_fly'); if (ev === 'olimpo:pousar') this.comps.delete('minecraft:can_fly'); } }
  getDynamicProperty(k) { return this.dyn[k]; } setDynamicProperty(k, v) { this.dyn[k] = v; }
  getProperty(k) { return this.props[k] ?? (k === 'olimpo:cabecas' ? 3 : undefined); } setProperty(k, v) { this.props[k] = v; LOG.push(['prop', this.typeId, k, v]); }
  getComponent(c) { if (c === 'minecraft:cursor_inventory') return this.cursor; if (c === 'minecraft:item') return this.itemComp; if (c === 'minecraft:scale') return this.scale; if (c === 'minecraft:health') return this.hp; if (c === 'minecraft:projectile') return this.proj; if (c === 'minecraft:onfire') return this.onfire; if (c === 'minecraft:inventory') return this.inv; if (c === 'minecraft:equippable') return this.eq; if (c === 'minecraft:is_baby') return this.baby; if (c === 'minecraft:variant') return this.variant; if (c === 'minecraft:tameable') return this.tameable; if (c === 'minecraft:tamemount') return this.tamemount; if (c === 'minecraft:riding') return this.riding; }
  hasComponent(c) { return c === 'minecraft:health' || !!(this.comps && this.comps.has(c)); }
  getEffect(id) { const e = this.effects.filter((x) => x[0] === id && (x[3] === undefined || cur < x[3] + x[1])).pop(); return e ? { duration: e[1], amplifier: e[2] } : undefined; }
  removeEffect(id) { this.effects = this.effects.filter((x) => x[0] !== id); LOG.push(['tira', this.typeId, id]); return true; }
  addEffect(id, d, o) { this.effects.push([id, d, o?.amplifier, cur]); LOG.push(['effect', this.typeId, id, d, o?.amplifier]); }
  applyDamage(a, o) { LOG.push(['damage', this.typeId, a, o?.cause, o?.damagingEntity?.typeId]); return true; }
  applyKnockback(h, v) { LOG.push(['knock', this.typeId, +h.x.toFixed(2), +h.z.toFixed(2), v]); }
  applyImpulse(v) { if (this instanceof Player) throw new Error('no impulse on players'); LOG.push(['impulso', this.typeId, +v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]); }
  clearVelocity() {}
  playAnimation(n, o) { LOG.push(['anim', this.typeId, n, o?.controller, o?.stopExpression, o?.blendOutTime]); }
  setRotation(r) { this.rot = { ...r }; }
  getRotation() { return this.rot ?? { x: 0, y: 0 }; }
  setOnFire(s) { LOG.push(['fogo', this.typeId, s]); return true; }
  remove() { this.isValid = false; const i = ENTS.indexOf(this); if (i >= 0) ENTS.splice(i, 1); LOG.push(['remove', this.typeId]); world.afterEvents.entityRemove.fire({ removedEntityId: this.id, typeId: this.typeId }); }
  getHeadLocation() { return { x: this.location.x, y: this.location.y + 1.6, z: this.location.z }; }
  getViewDirection() { return this.view ?? { x: 0, y: 0, z: 1 }; }
  getVelocity() { return this.vel ?? { x: 0, y: 0, z: 0 }; }
  teleport(l) { this.location = { ...l }; LOG.push(['tp', this.typeId, +l.x.toFixed(1), l.y, +l.z.toFixed(1)]); }
  lookAt() {} extinguishFire() { LOG.push(['apaga', this.typeId]); return true; } matches(o) { return (o.families || []).every((f) => (this.families || []).includes(f)); }
  getEntitiesFromViewDirection() { return this.lookEnts ?? []; } getBlockFromViewDirection() { return { block: block(this.dimension, { x: this.location.x, y: 64, z: this.location.z + 10 }) }; }
  runCommand(c) { LOG.push(['cmd', c]); }
  kill() { LOG.push(['kill', this.typeId]); this.remove(); return true; }
}
export class Player extends Entity {
  constructor(name, loc, dim) { super('minecraft:player', loc, dim); this.name = name; this.families = ['player']; this.selectedSlotIndex = 0; this.mode = 'Survival';
    const slots = new Array(36).fill(undefined); this.slots = slots;
    this.inv = { container: { size: 36, getItem: (i) => slots[i], setItem: (i, it) => { slots[i] = it; }, addItem: (it) => { const i = slots.findIndex((x) => !x); if (i < 0) return it; slots[i] = it; LOG.push(['give', this.name, it.typeId, it.lockMode, it.keepOnDeath]); } } };
    this.equip = {}; this.eq = { getEquipment: (s) => (s === 'Mainhand' ? slots[this.selectedSlotIndex] : this.equip[s]), setEquipment: (s, it) => { this.equip[s] = it; } };
    this.onScreenDisplay = { setActionBar: (t) => LOG.push(['actionbar', this.name, t]), setTitle: (t, o) => LOG.push(['title', this.name, t, o?.subtitle]) };
    this.inputInfo = { getButtonState: () => this.jumpHeld ? 'Pressed' : 'Released', getMovementVector: () => this.mov ?? { x: 0, y: 0 } }; this.cursor = { item: undefined, clear() { this.item = undefined; LOG.push(['cursor_limpo']); } }; this.inputPermissions = { setPermissionCategory: (c, v) => LOG.push(['perm', this.name, c, v]) };
  }
  addLevels(n) { LOG.push(['niveis', this.name, n]); return n; }
  getGameMode() { return this.mode; } sendMessage(m) { LOG.push(['msg', this.name, m]); } playSound() {} spawnParticle() {} startItemCooldown(c, t) { LOG.push(['cooldown', c, t]); }
}
const within = (e, o) => { if (o.location && o.volume) { const l = e.location, a = o.location, v = o.volume; if (l.x < a.x || l.x > a.x + v.x || l.y < a.y || l.y > a.y + v.y || l.z < a.z || l.z > a.z + v.z) return false; }
  if (o.location && o.maxDistance !== undefined) { const d = Math.hypot(e.location.x - o.location.x, e.location.y - o.location.y, e.location.z - o.location.z); if (d > o.maxDistance) return false; }
  if (o.type && e.typeId !== o.type) return false; if (o.tags && !o.tags.every((t) => e.tags && e.tags.has(t))) return false; if (o.families && !o.families.every((f) => (e.families || []).includes(f))) return false;
  if (o.excludeTypes && o.excludeTypes.includes(e.typeId)) return false; if (o.excludeFamilies && o.excludeFamilies.some((f) => (e.families || []).includes(f))) return false; if (o.excludeGameModes && e.mode && o.excludeGameModes.includes(e.mode)) return false; return true; };
const FAM = { 'olimpo:cronos': ['cronos', 'olimpo_chefe', 'monster', 'mob'], 'olimpo:cerbero': ['cerbero', 'olimpo_chefe', 'monster', 'mob'], 'olimpo:hades': ['hades', 'olimpo_chefe', 'monster', 'mob'], 'olimpo:guerreiro_tartaro': ['guerreiro_tartaro', 'undead', 'monster', 'mob'], 'olimpo:cerberinho': ['cerberinho', 'olimpo_bicho', 'mob'], 'olimpo:cerbero_amigo': ['cerbero_amigo', 'olimpo_bicho', 'mob'], 'olimpo:minotauro': ['minotauro', 'olimpo_chefe', 'monster', 'mob'], 'olimpo:medusa': ['medusa', 'olimpo_chefe', 'monster', 'mob'], 'olimpo:hidra': ['hidra', 'olimpo_chefe', 'monster', 'mob'], 'olimpo:ciclope': ['ciclope', 'olimpo_chefe', 'monster', 'mob'], 'olimpo:sombra_guerreiro': ['sombra_guerreiro', 'olimpo_aliado', 'mob'], 'olimpo:ceto': ['ceto', 'olimpo_chefe', 'monster', 'mob'], 'olimpo:poseidon': ['poseidon', 'olimpo_chefe', 'monster', 'mob'], 'olimpo:filhote_ceto': ['filhote_ceto', 'olimpo_bicho', 'mob'], 'olimpo:ceto_montaria': ['ceto_montaria', 'olimpo_montaria', 'mob'], 'olimpo:bolha': ['bolha', 'olimpo_efeito', 'inanimate'], 'olimpo:tridente_voador': ['tridente_voador', 'olimpo_efeito', 'inanimate'], 'olimpo:tritao': ['tritao', 'monster', 'mob'], 'olimpo:aguia': ['aguia', 'olimpo_chefe', 'monster', 'mob'], 'olimpo:zeus': ['zeus', 'olimpo_chefe', 'monster', 'mob'], 'olimpo:filhote_aguia': ['filhote_aguia', 'olimpo_bicho', 'mob'], 'olimpo:aguia_montaria': ['aguia_montaria', 'olimpo_montaria', 'mob'], 'olimpo:lanca_voadora': ['lanca_voadora', 'olimpo_efeito', 'inanimate'], 'olimpo:flecha_prata': ['flecha_prata', 'olimpo_efeito', 'inanimate'], ...Object.fromEntries(['lanca', 'dardo', 'machadinha', 'rede'].map((k) => [`olimpo:arena_${k}_voa`, [`arena_${k}_voa`, 'olimpo_efeito', 'inanimate']])), 'olimpo:raio_voador': ['raio_voador', 'olimpo_efeito', 'inanimate'], 'minecraft:ender_dragon': ['dragon', 'monster', 'mob'], 'minecraft:ender_crystal': ['inanimate'], 'minecraft:lightning_bolt': ['lightning'] };
export const dim = {
  id: 'minecraft:overworld',
  heightRange: { min: -64, max: 320 },
  getBlock: (l) => block(dim, l), getTopmostBlock: (l, min) => { TOPO.n++; for (let y = min ?? 200; y > 40; y--) { const b = block(dim, { x: l.x, y, z: l.z }); if (!b.isAir) return b; } },
  getSkyLightLevel: (l) => { for (let y = Math.floor(l.y) + 1; y <= 200; y++) if (!block(dim, { x: l.x, y, z: l.z }).isAir) return 0; return 15; },
  setBlockType: (l, id) => { BLOCKS.set(bkey(l), id); }, setBlockPermutation: (l, p) => { BLOCKS.set(bkey(l), p.id); },
  fillBlocks: (v, id, o) => { const nome = typeof id === 'string' ? id : id.id; LOG.push(['encher', nome]); const so = o?.blockFilter?.includeTypes; for (let x = Math.min(v.from.x, v.to.x); x <= Math.max(v.from.x, v.to.x); x++) for (let y = Math.min(v.from.y, v.to.y); y <= Math.max(v.from.y, v.to.y); y++) for (let z = Math.min(v.from.z, v.to.z); z <= Math.max(v.from.z, v.to.z); z++) { if (so && !so.includes(block(dim, { x, y, z }).typeId)) continue; BLOCKS.set(`${x},${y},${z}`, nome); } },
  isChunkLoaded: () => true, setWeather: (w, d) => { LOG.push(['clima', w, d]); },
  getBiome: (l) => ({ id: BIOMA.f(l) }),
  getBlockFromRay: (from, dir, o) => { const max = o?.maxDistance ?? 10; for (let t = 0.2; t <= max; t += 0.2) { const b = block(dim, { x: from.x + dir.x * t, y: from.y + dir.y * t, z: from.z + dir.z * t }); if (!b.isAir) return { block: b }; } },
  spawnEntity: (id, l, op) => { const e = new Entity(id, l, dim); if (id === 'olimpo:mochila_aberta') e.inv = { container: caixa(27) }; if (op?.spawnEvent) LOG.push(['evento', id, op.spawnEvent]); if (id === 'minecraft:arrow' || id === 'minecraft:thrown_trident' || id === 'olimpo:pedra') e.proj = { owner: undefined, shoot: (v) => LOG.push(['tiro', id, e.proj.owner?.typeId, +v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]) }; e.families = FAM[id] || (id.startsWith('olimpo:') ? ['monster', 'mob'] : ['mob']); if (id === 'olimpo:ceto_montaria' || id === 'olimpo:aguia_montaria') e.tamemount = { isTamed: false, tameToPlayer(fx, pl) { this.isTamed = true; LOG.push(['domou', id, pl.name]); return true; }, tame() { this.isTamed = true; } }; if (id === 'olimpo:cerberinho' || id === 'olimpo:cerbero_amigo' || id === 'minecraft:wolf' || id === 'olimpo:filhote_ceto' || id === 'olimpo:filhote_aguia') e.tameable = { isTamed: false, tamedToPlayerId: undefined, tame(pl) { this.isTamed = true; this.tamedToPlayerId = pl.id; LOG.push(['domou', id, pl.name]); return true; } }; ENTS.push(e); LOG.push(['spawn', id, +l.x.toFixed(1), +l.y.toFixed(1), +l.z.toFixed(1)]); world.afterEvents.entitySpawn.fire({ entity: e, cause: 'Spawned' }); return e; },
  getEntities: (o = {}) => ENTS.filter((e) => e.isValid && within(e, o)), getPlayers: (o = {}) => ENTS.filter((e) => e instanceof Player && within(e, o)),
  spawnParticle: () => {}, playSound: (id) => LOG.push(['som', id]),
  spawnItem: (it, l) => { LOG.push(['item', it.typeId, it.amount]); return new Entity('minecraft:item', l, dim); },
};
export const BIOMA = { f: () => 'minecraft:plains' };
export const wdyn = {};
export const ESTRUTURAS = new Map();
export const TA = { criadas: 0, max: 0 };
const areas = new Map();
export const world = {
  hora: 6000, dia: 0, getTimeOfDay() { return this.hora; }, getDay() { return this.dia; }, getAbsoluteTime() { return this.dia * 24000 + this.hora; }, setAbsoluteTime(v) { this.dia = Math.floor(v / 24000); this.hora = ((v % 24000) + 24000) % 24000; LOG.push(['tempo', v]); }, getDefaultSpawnLocation() { return { x: 0, y: 64, z: 0 }; }, setTimeOfDay(h) { this.hora = h; LOG.push(['hora', h]); },
  beforeEvents: evs(['entityHurt', 'effectAdd', 'explosion', 'playerInteractWithEntity']),
  afterEvents: evs(['playerSpawn', 'worldLoad', 'playerLeave', 'entitySpawn', 'entityHurt', 'entityDie', 'projectileHitEntity', 'playerButtonInput', 'entityRemove', 'projectileHitBlock', 'playerDimensionChange', 'itemUse', 'playerInteractWithBlock', 'playerSwingStart', 'entityHitEntity', 'entityContainerOpened', 'weatherChange', 'playerBreakBlock', 'playerPlaceBlock', 'playerInteractWithEntity']),
  getAllPlayers: () => ENTS.filter((e) => e instanceof Player), getDimension: (id) => (id === 'overworld' || id === 'minecraft:overworld' ? dim : { getEntities: () => [] }),
  getEntity: (id) => ENTS.find((e) => e.id === id && e.isValid),
  getDynamicProperty: (k) => wdyn[k], getDynamicPropertyIds: () => Object.keys(wdyn), setDynamicProperty: (k, v) => { if (v === undefined) delete wdyn[k]; else wdyn[k] = v; LOG.push(['wdyn', k, typeof v === 'string' ? v.length : v]); },
  structureManager: {
    get: (n) => ESTRUTURAS.get(n),
    delete: (n) => ESTRUTURAS.delete(n),
    createFromWorld: (n, d, a, b, o) => {
      if (ESTRUTURAS.has(n)) throw new Error('estrutura já existe: ' + n);
      const dentro = (e) => { const l = e.location; return Math.floor(l.x) >= a.x && Math.floor(l.x) <= b.x && Math.floor(l.y) >= a.y && Math.floor(l.y) <= b.y && Math.floor(l.z) >= a.z && Math.floor(l.z) <= b.z; };
      const ents = o?.includeEntities === false ? [] : ENTS.filter((e) => e.isValid && !(e instanceof Player) && dentro(e)).map((e) => ({ typeId: e.typeId, rel: { x: e.location.x - a.x, y: e.location.y - a.y, z: e.location.z - a.z }, tags: [...e.tags], props: { ...e.props }, nameTag: e.nameTag, itens: e.inv ? Array.from({ length: e.inv.container.size }, (_, i) => e.inv.container.getItem(i)?.clone()) : undefined }));
      const s = { id: n, ents, modo: o?.saveMode }; ESTRUTURAS.set(n, s); LOG.push(['estrutura', n, ents.length]); return s; },
    place: (s, d, l, o) => { const st = typeof s === 'string' ? ESTRUTURAS.get(s) : s; if (!st) throw new Error('sem estrutura'); LOG.push(['coloca', st.id]);
      if (o?.includeEntities === false) return;
      for (const c of st.ents) { const e = dim.spawnEntity(c.typeId, { x: l.x + c.rel.x, y: l.y + c.rel.y, z: l.z + c.rel.z }); e.tags = new Set(c.tags); e.props = { ...c.props }; e.nameTag = c.nameTag; if (c.itens) c.itens.forEach((x, i) => e.inv.container.setItem(i, x?.clone())); } },
  },
  tickingAreaManager: {
    maxChunkCount: 40, get chunkCount() { let n = 0; for (const a of areas.values()) n += a; return n; },
    hasTickingArea: (n) => areas.has(n), removeTickingArea: (n) => { areas.delete(n); },
    createTickingArea: (n, o) => { const c = (Math.floor(o.to.x / 16) - Math.floor(o.from.x / 16) + 1) * (Math.floor(o.to.z / 16) - Math.floor(o.from.z / 16) + 1);
      let tot = c; for (const a of areas.values()) tot += a; if (tot > 40) return Promise.reject(new Error('limite'));
      areas.set(n, c); TA.criadas++; TA.max = Math.max(TA.max, tot); return new Promise((r) => system.runTimeout(r, 3)); },
  },
};
