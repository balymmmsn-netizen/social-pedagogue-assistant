/** Keeps the journal in this browser. Nothing here, or anywhere else in the app, uses the network. */
'use strict';
const Store = (Model => {
  const keys = {
    journal: 'social-pedagogue.journal.v2',
    preferences: 'social-pedagogue.preferences',
    damaged: 'social-pedagogue.journal.damaged',
    version1: 'social-pedagogue.journal.v1',
    version1Language: 'social-pedagogue.journal.v1.lang',
  };
  // state: new (nothing saved yet), ready, damaged (saved text cannot be read), memory (no storage in this browser)
  const store = {state: 'new', journal: Model.empty(), raw: null, damaged: null, preferences: {}};

  const read = key => localStorage.getItem(key);

  function load() {
    Object.assign(store, {state: 'new', journal: Model.empty(), raw: null});
    let legacy;
    try {
      store.raw = read(keys.journal);
      legacy = read(keys.version1);
    } catch {
      store.state = 'memory';
      return store;
    }
    try {
      store.preferences = {language: read(keys.version1Language) || undefined, ...JSON.parse(read(keys.preferences) || '{}')};
    } catch {
      store.preferences = {};
    }
    const text = store.raw ?? legacy;
    if (text === null) return store;
    try {
      // A version 1 journal stays where it is. The first saved change writes the new format next to it.
      store.journal = Model.unpack(text);
      store.state = 'ready';
    } catch {
      store.damaged = text;
      store.state = 'damaged';
    }
    return store;
  }

  /** Returns 'saved', 'conflict' when another tab has changed the journal, or 'failed'. */
  function save(journal) {
    try {
      const text = Model.pack(journal);
      if (store.state !== 'memory') {
        if (store.state === 'damaged' || read(keys.journal) !== store.raw) return 'conflict';
        localStorage.setItem(keys.journal, text);
        store.raw = text;
        store.state = 'ready';
      }
      store.journal = journal;
      return 'saved';
    } catch {
      return 'failed';
    }
  }

  /** Sets an unreadable journal aside, so that a new one can be started or a backup opened. */
  function setAside() {
    localStorage.setItem(keys.damaged, store.damaged);
    store.state = 'ready';
    return save(Model.empty());
  }

  function prefer(changes) {
    Object.assign(store.preferences, changes);
    try {
      localStorage.setItem(keys.preferences, JSON.stringify(store.preferences));
    } catch {
      // Preferences are a convenience. The journal works without them.
    }
  }

  return Object.assign(store, {keys, load, save, setAside, prefer});
})(typeof require === 'function' ? require('./model.js') : Model);
if (typeof module === 'object') module.exports = Store;
