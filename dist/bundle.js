var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// ../home/sandbox/node_modules/howler/dist/howler.js
var require_howler = __commonJS({
  "../home/sandbox/node_modules/howler/dist/howler.js"(exports) {
    (function() {
      "use strict";
      var HowlerGlobal2 = function() {
        this.init();
      };
      HowlerGlobal2.prototype = {
        /**
         * Initialize the global Howler object.
         * @return {Howler}
         */
        init: function() {
          var self = this || Howler3;
          self._counter = 1e3;
          self._html5AudioPool = [];
          self.html5PoolSize = 10;
          self._codecs = {};
          self._howls = [];
          self._muted = false;
          self._volume = 1;
          self._canPlayEvent = "canplaythrough";
          self._navigator = typeof window !== "undefined" && window.navigator ? window.navigator : null;
          self.masterGain = null;
          self.noAudio = false;
          self.usingWebAudio = true;
          self.autoSuspend = true;
          self.ctx = null;
          self.autoUnlock = true;
          self._setup();
          return self;
        },
        /**
         * Get/set the global volume for all sounds.
         * @param  {Float} vol Volume from 0.0 to 1.0.
         * @return {Howler/Float}     Returns self or current volume.
         */
        volume: function(vol) {
          var self = this || Howler3;
          vol = parseFloat(vol);
          if (!self.ctx) {
            setupAudioContext();
          }
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            self._volume = vol;
            if (self._muted) {
              return self;
            }
            if (self.usingWebAudio) {
              self.masterGain.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node) {
                    sound._node.volume = sound._volume * vol;
                  }
                }
              }
            }
            return self;
          }
          return self._volume;
        },
        /**
         * Handle muting and unmuting globally.
         * @param  {Boolean} muted Is muted or not.
         */
        mute: function(muted) {
          var self = this || Howler3;
          if (!self.ctx) {
            setupAudioContext();
          }
          self._muted = muted;
          if (self.usingWebAudio) {
            self.masterGain.gain.setValueAtTime(muted ? 0 : self._volume, Howler3.ctx.currentTime);
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (!self._howls[i]._webAudio) {
              var ids = self._howls[i]._getSoundIds();
              for (var j = 0; j < ids.length; j++) {
                var sound = self._howls[i]._soundById(ids[j]);
                if (sound && sound._node) {
                  sound._node.muted = muted ? true : sound._muted;
                }
              }
            }
          }
          return self;
        },
        /**
         * Handle stopping all sounds globally.
         */
        stop: function() {
          var self = this || Howler3;
          for (var i = 0; i < self._howls.length; i++) {
            self._howls[i].stop();
          }
          return self;
        },
        /**
         * Unload and destroy all currently loaded Howl objects.
         * @return {Howler}
         */
        unload: function() {
          var self = this || Howler3;
          for (var i = self._howls.length - 1; i >= 0; i--) {
            self._howls[i].unload();
          }
          if (self.usingWebAudio && self.ctx && typeof self.ctx.close !== "undefined") {
            self.ctx.close();
            self.ctx = null;
            setupAudioContext();
          }
          return self;
        },
        /**
         * Check for codec support of specific extension.
         * @param  {String} ext Audio file extention.
         * @return {Boolean}
         */
        codecs: function(ext) {
          return (this || Howler3)._codecs[ext.replace(/^x-/, "")];
        },
        /**
         * Setup various state values for global tracking.
         * @return {Howler}
         */
        _setup: function() {
          var self = this || Howler3;
          self.state = self.ctx ? self.ctx.state || "suspended" : "suspended";
          self._autoSuspend();
          if (!self.usingWebAudio) {
            if (typeof Audio !== "undefined") {
              try {
                var test = new Audio();
                if (typeof test.oncanplaythrough === "undefined") {
                  self._canPlayEvent = "canplay";
                }
              } catch (e) {
                self.noAudio = true;
              }
            } else {
              self.noAudio = true;
            }
          }
          try {
            var test = new Audio();
            if (test.muted) {
              self.noAudio = true;
            }
          } catch (e) {
          }
          if (!self.noAudio) {
            self._setupCodecs();
          }
          return self;
        },
        /**
         * Check for browser support for various codecs and cache the results.
         * @return {Howler}
         */
        _setupCodecs: function() {
          var self = this || Howler3;
          var audioTest = null;
          try {
            audioTest = typeof Audio !== "undefined" ? new Audio() : null;
          } catch (err) {
            return self;
          }
          if (!audioTest || typeof audioTest.canPlayType !== "function") {
            return self;
          }
          var mpegTest = audioTest.canPlayType("audio/mpeg;").replace(/^no$/, "");
          var ua = self._navigator ? self._navigator.userAgent : "";
          var checkOpera = ua.match(/OPR\/(\d+)/g);
          var isOldOpera = checkOpera && parseInt(checkOpera[0].split("/")[1], 10) < 33;
          var checkSafari = ua.indexOf("Safari") !== -1 && ua.indexOf("Chrome") === -1;
          var safariVersion = ua.match(/Version\/(.*?) /);
          var isOldSafari = checkSafari && safariVersion && parseInt(safariVersion[1], 10) < 15;
          self._codecs = {
            mp3: !!(!isOldOpera && (mpegTest || audioTest.canPlayType("audio/mp3;").replace(/^no$/, ""))),
            mpeg: !!mpegTest,
            opus: !!audioTest.canPlayType('audio/ogg; codecs="opus"').replace(/^no$/, ""),
            ogg: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            oga: !!audioTest.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/, ""),
            wav: !!(audioTest.canPlayType('audio/wav; codecs="1"') || audioTest.canPlayType("audio/wav")).replace(/^no$/, ""),
            aac: !!audioTest.canPlayType("audio/aac;").replace(/^no$/, ""),
            caf: !!audioTest.canPlayType("audio/x-caf;").replace(/^no$/, ""),
            m4a: !!(audioTest.canPlayType("audio/x-m4a;") || audioTest.canPlayType("audio/m4a;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            m4b: !!(audioTest.canPlayType("audio/x-m4b;") || audioTest.canPlayType("audio/m4b;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            mp4: !!(audioTest.canPlayType("audio/x-mp4;") || audioTest.canPlayType("audio/mp4;") || audioTest.canPlayType("audio/aac;")).replace(/^no$/, ""),
            weba: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            webm: !!(!isOldSafari && audioTest.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/, "")),
            dolby: !!audioTest.canPlayType('audio/mp4; codecs="ec-3"').replace(/^no$/, ""),
            flac: !!(audioTest.canPlayType("audio/x-flac;") || audioTest.canPlayType("audio/flac;")).replace(/^no$/, "")
          };
          return self;
        },
        /**
         * Some browsers/devices will only allow audio to be played after a user interaction.
         * Attempt to automatically unlock audio on the first user interaction.
         * Concept from: http://paulbakaus.com/tutorials/html5/web-audio-on-ios/
         * @return {Howler}
         */
        _unlockAudio: function() {
          var self = this || Howler3;
          if (self._audioUnlocked || !self.ctx) {
            return;
          }
          self._audioUnlocked = false;
          self.autoUnlock = false;
          if (!self._mobileUnloaded && self.ctx.sampleRate !== 44100) {
            self._mobileUnloaded = true;
            self.unload();
          }
          self._scratchBuffer = self.ctx.createBuffer(1, 1, 22050);
          var unlock = function(e) {
            while (self._html5AudioPool.length < self.html5PoolSize) {
              try {
                var audioNode = new Audio();
                audioNode._unlocked = true;
                self._releaseHtml5Audio(audioNode);
              } catch (e2) {
                self.noAudio = true;
                break;
              }
            }
            for (var i = 0; i < self._howls.length; i++) {
              if (!self._howls[i]._webAudio) {
                var ids = self._howls[i]._getSoundIds();
                for (var j = 0; j < ids.length; j++) {
                  var sound = self._howls[i]._soundById(ids[j]);
                  if (sound && sound._node && !sound._node._unlocked) {
                    sound._node._unlocked = true;
                    sound._node.load();
                  }
                }
              }
            }
            self._autoResume();
            var source = self.ctx.createBufferSource();
            source.buffer = self._scratchBuffer;
            source.connect(self.ctx.destination);
            if (typeof source.start === "undefined") {
              source.noteOn(0);
            } else {
              source.start(0);
            }
            if (typeof self.ctx.resume === "function") {
              self.ctx.resume();
            }
            source.onended = function() {
              source.disconnect(0);
              self._audioUnlocked = true;
              document.removeEventListener("touchstart", unlock, true);
              document.removeEventListener("touchend", unlock, true);
              document.removeEventListener("click", unlock, true);
              document.removeEventListener("keydown", unlock, true);
              for (var i2 = 0; i2 < self._howls.length; i2++) {
                self._howls[i2]._emit("unlock");
              }
            };
          };
          document.addEventListener("touchstart", unlock, true);
          document.addEventListener("touchend", unlock, true);
          document.addEventListener("click", unlock, true);
          document.addEventListener("keydown", unlock, true);
          return self;
        },
        /**
         * Get an unlocked HTML5 Audio object from the pool. If none are left,
         * return a new Audio object and throw a warning.
         * @return {Audio} HTML5 Audio object.
         */
        _obtainHtml5Audio: function() {
          var self = this || Howler3;
          if (self._html5AudioPool.length) {
            return self._html5AudioPool.pop();
          }
          var testPlay = new Audio().play();
          if (testPlay && typeof Promise !== "undefined" && (testPlay instanceof Promise || typeof testPlay.then === "function")) {
            testPlay.catch(function() {
              console.warn("HTML5 Audio pool exhausted, returning potentially locked audio object.");
            });
          }
          return new Audio();
        },
        /**
         * Return an activated HTML5 Audio object to the pool.
         * @return {Howler}
         */
        _releaseHtml5Audio: function(audio2) {
          var self = this || Howler3;
          if (audio2._unlocked) {
            self._html5AudioPool.push(audio2);
          }
          return self;
        },
        /**
         * Automatically suspend the Web Audio AudioContext after no sound has played for 30 seconds.
         * This saves processing/energy and fixes various browser-specific bugs with audio getting stuck.
         * @return {Howler}
         */
        _autoSuspend: function() {
          var self = this;
          if (!self.autoSuspend || !self.ctx || typeof self.ctx.suspend === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          for (var i = 0; i < self._howls.length; i++) {
            if (self._howls[i]._webAudio) {
              for (var j = 0; j < self._howls[i]._sounds.length; j++) {
                if (!self._howls[i]._sounds[j]._paused) {
                  return self;
                }
              }
            }
          }
          if (self._suspendTimer) {
            clearTimeout(self._suspendTimer);
          }
          self._suspendTimer = setTimeout(function() {
            if (!self.autoSuspend) {
              return;
            }
            self._suspendTimer = null;
            self.state = "suspending";
            var handleSuspension = function() {
              self.state = "suspended";
              if (self._resumeAfterSuspend) {
                delete self._resumeAfterSuspend;
                self._autoResume();
              }
            };
            self.ctx.suspend().then(handleSuspension, handleSuspension);
          }, 3e4);
          return self;
        },
        /**
         * Automatically resume the Web Audio AudioContext when a new sound is played.
         * @return {Howler}
         */
        _autoResume: function() {
          var self = this;
          if (!self.ctx || typeof self.ctx.resume === "undefined" || !Howler3.usingWebAudio) {
            return;
          }
          if (self.state === "running" && self.ctx.state !== "interrupted" && self._suspendTimer) {
            clearTimeout(self._suspendTimer);
            self._suspendTimer = null;
          } else if (self.state === "suspended" || self.state === "running" && self.ctx.state === "interrupted") {
            self.ctx.resume().then(function() {
              self.state = "running";
              for (var i = 0; i < self._howls.length; i++) {
                self._howls[i]._emit("resume");
              }
            });
            if (self._suspendTimer) {
              clearTimeout(self._suspendTimer);
              self._suspendTimer = null;
            }
          } else if (self.state === "suspending") {
            self._resumeAfterSuspend = true;
          }
          return self;
        }
      };
      var Howler3 = new HowlerGlobal2();
      var Howl3 = function(o) {
        var self = this;
        if (!o.src || o.src.length === 0) {
          console.error("An array of source files must be passed with any new Howl.");
          return;
        }
        self.init(o);
      };
      Howl3.prototype = {
        /**
         * Initialize a new Howl group object.
         * @param  {Object} o Passed in properties for this group.
         * @return {Howl}
         */
        init: function(o) {
          var self = this;
          if (!Howler3.ctx) {
            setupAudioContext();
          }
          self._autoplay = o.autoplay || false;
          self._format = typeof o.format !== "string" ? o.format : [o.format];
          self._html5 = o.html5 || false;
          self._muted = o.mute || false;
          self._loop = o.loop || false;
          self._pool = o.pool || 5;
          self._preload = typeof o.preload === "boolean" || o.preload === "metadata" ? o.preload : true;
          self._rate = o.rate || 1;
          self._sprite = o.sprite || {};
          self._src = typeof o.src !== "string" ? o.src : [o.src];
          self._volume = o.volume !== void 0 ? o.volume : 1;
          self._xhr = {
            method: o.xhr && o.xhr.method ? o.xhr.method : "GET",
            headers: o.xhr && o.xhr.headers ? o.xhr.headers : null,
            withCredentials: o.xhr && o.xhr.withCredentials ? o.xhr.withCredentials : false
          };
          self._duration = 0;
          self._state = "unloaded";
          self._sounds = [];
          self._endTimers = {};
          self._queue = [];
          self._playLock = false;
          self._onend = o.onend ? [{ fn: o.onend }] : [];
          self._onfade = o.onfade ? [{ fn: o.onfade }] : [];
          self._onload = o.onload ? [{ fn: o.onload }] : [];
          self._onloaderror = o.onloaderror ? [{ fn: o.onloaderror }] : [];
          self._onplayerror = o.onplayerror ? [{ fn: o.onplayerror }] : [];
          self._onpause = o.onpause ? [{ fn: o.onpause }] : [];
          self._onplay = o.onplay ? [{ fn: o.onplay }] : [];
          self._onstop = o.onstop ? [{ fn: o.onstop }] : [];
          self._onmute = o.onmute ? [{ fn: o.onmute }] : [];
          self._onvolume = o.onvolume ? [{ fn: o.onvolume }] : [];
          self._onrate = o.onrate ? [{ fn: o.onrate }] : [];
          self._onseek = o.onseek ? [{ fn: o.onseek }] : [];
          self._onunlock = o.onunlock ? [{ fn: o.onunlock }] : [];
          self._onresume = [];
          self._webAudio = Howler3.usingWebAudio && !self._html5;
          if (typeof Howler3.ctx !== "undefined" && Howler3.ctx && Howler3.autoUnlock) {
            Howler3._unlockAudio();
          }
          Howler3._howls.push(self);
          if (self._autoplay) {
            self._queue.push({
              event: "play",
              action: function() {
                self.play();
              }
            });
          }
          if (self._preload && self._preload !== "none") {
            self.load();
          }
          return self;
        },
        /**
         * Load the audio file.
         * @return {Howler}
         */
        load: function() {
          var self = this;
          var url = null;
          if (Howler3.noAudio) {
            self._emit("loaderror", null, "No audio support.");
            return;
          }
          if (typeof self._src === "string") {
            self._src = [self._src];
          }
          for (var i = 0; i < self._src.length; i++) {
            var ext, str;
            if (self._format && self._format[i]) {
              ext = self._format[i];
            } else {
              str = self._src[i];
              if (typeof str !== "string") {
                self._emit("loaderror", null, "Non-string found in selected audio sources - ignoring.");
                continue;
              }
              ext = /^data:audio\/([^;,]+);/i.exec(str);
              if (!ext) {
                ext = /\.([^.]+)$/.exec(str.split("?", 1)[0]);
              }
              if (ext) {
                ext = ext[1].toLowerCase();
              }
            }
            if (!ext) {
              console.warn('No file extension was found. Consider using the "format" property or specify an extension.');
            }
            if (ext && Howler3.codecs(ext)) {
              url = self._src[i];
              break;
            }
          }
          if (!url) {
            self._emit("loaderror", null, "No codec support for selected audio sources.");
            return;
          }
          self._src = url;
          self._state = "loading";
          if (window.location.protocol === "https:" && url.slice(0, 5) === "http:") {
            self._html5 = true;
            self._webAudio = false;
          }
          new Sound2(self);
          if (self._webAudio) {
            loadBuffer(self);
          }
          return self;
        },
        /**
         * Play a sound or resume previous playback.
         * @param  {String/Number} sprite   Sprite name for sprite playback or sound id to continue previous.
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Number}          Sound ID.
         */
        play: function(sprite, internal) {
          var self = this;
          var id = null;
          if (typeof sprite === "number") {
            id = sprite;
            sprite = null;
          } else if (typeof sprite === "string" && self._state === "loaded" && !self._sprite[sprite]) {
            return null;
          } else if (typeof sprite === "undefined") {
            sprite = "__default";
            if (!self._playLock) {
              var num = 0;
              for (var i = 0; i < self._sounds.length; i++) {
                if (self._sounds[i]._paused && !self._sounds[i]._ended) {
                  num++;
                  id = self._sounds[i]._id;
                }
              }
              if (num === 1) {
                sprite = null;
              } else {
                id = null;
              }
            }
          }
          var sound = id ? self._soundById(id) : self._inactiveSound();
          if (!sound) {
            return null;
          }
          if (id && !sprite) {
            sprite = sound._sprite || "__default";
          }
          if (self._state !== "loaded") {
            sound._sprite = sprite;
            sound._ended = false;
            var soundId = sound._id;
            self._queue.push({
              event: "play",
              action: function() {
                self.play(soundId);
              }
            });
            return soundId;
          }
          if (id && !sound._paused) {
            if (!internal) {
              self._loadQueue("play");
            }
            return sound._id;
          }
          if (self._webAudio) {
            Howler3._autoResume();
          }
          var seek = Math.max(0, sound._seek > 0 ? sound._seek : self._sprite[sprite][0] / 1e3);
          var duration = Math.max(0, (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3 - seek);
          var timeout = duration * 1e3 / Math.abs(sound._rate);
          var start = self._sprite[sprite][0] / 1e3;
          var stop = (self._sprite[sprite][0] + self._sprite[sprite][1]) / 1e3;
          sound._sprite = sprite;
          sound._ended = false;
          var setParams = function() {
            sound._paused = false;
            sound._seek = seek;
            sound._start = start;
            sound._stop = stop;
            sound._loop = !!(sound._loop || self._sprite[sprite][2]);
          };
          if (seek >= stop) {
            self._ended(sound);
            return;
          }
          var node = sound._node;
          if (self._webAudio) {
            var playWebAudio = function() {
              self._playLock = false;
              setParams();
              self._refreshBuffer(sound);
              var vol = sound._muted || self._muted ? 0 : sound._volume;
              node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
              sound._playStart = Howler3.ctx.currentTime;
              if (typeof node.bufferSource.start === "undefined") {
                sound._loop ? node.bufferSource.noteGrainOn(0, seek, 86400) : node.bufferSource.noteGrainOn(0, seek, duration);
              } else {
                sound._loop ? node.bufferSource.start(0, seek, 86400) : node.bufferSource.start(0, seek, duration);
              }
              if (timeout !== Infinity) {
                self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
              }
              if (!internal) {
                setTimeout(function() {
                  self._emit("play", sound._id);
                  self._loadQueue();
                }, 0);
              }
            };
            if (Howler3.state === "running" && Howler3.ctx.state !== "interrupted") {
              playWebAudio();
            } else {
              self._playLock = true;
              self.once("resume", playWebAudio);
              self._clearTimer(sound._id);
            }
          } else {
            var playHtml5 = function() {
              node.currentTime = seek;
              node.muted = sound._muted || self._muted || Howler3._muted || node.muted;
              node.volume = sound._volume * Howler3.volume();
              node.playbackRate = sound._rate;
              try {
                var play = node.play();
                if (play && typeof Promise !== "undefined" && (play instanceof Promise || typeof play.then === "function")) {
                  self._playLock = true;
                  setParams();
                  play.then(function() {
                    self._playLock = false;
                    node._unlocked = true;
                    if (!internal) {
                      self._emit("play", sound._id);
                    } else {
                      self._loadQueue();
                    }
                  }).catch(function() {
                    self._playLock = false;
                    self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                    sound._ended = true;
                    sound._paused = true;
                  });
                } else if (!internal) {
                  self._playLock = false;
                  setParams();
                  self._emit("play", sound._id);
                }
                node.playbackRate = sound._rate;
                if (node.paused) {
                  self._emit("playerror", sound._id, "Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");
                  return;
                }
                if (sprite !== "__default" || sound._loop) {
                  self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
                } else {
                  self._endTimers[sound._id] = function() {
                    self._ended(sound);
                    node.removeEventListener("ended", self._endTimers[sound._id], false);
                  };
                  node.addEventListener("ended", self._endTimers[sound._id], false);
                }
              } catch (err) {
                self._emit("playerror", sound._id, err);
              }
            };
            if (node.src === "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA") {
              node.src = self._src;
              node.load();
            }
            var loadedNoReadyState = window && window.ejecta || !node.readyState && Howler3._navigator.isCocoonJS;
            if (node.readyState >= 3 || loadedNoReadyState) {
              playHtml5();
            } else {
              self._playLock = true;
              self._state = "loading";
              var listener = function() {
                self._state = "loaded";
                playHtml5();
                node.removeEventListener(Howler3._canPlayEvent, listener, false);
              };
              node.addEventListener(Howler3._canPlayEvent, listener, false);
              self._clearTimer(sound._id);
            }
          }
          return sound._id;
        },
        /**
         * Pause playback and save current position.
         * @param  {Number} id The sound ID (empty to pause all in group).
         * @return {Howl}
         */
        pause: function(id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "pause",
              action: function() {
                self.pause(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound && !sound._paused) {
              sound._seek = self.seek(ids[i]);
              sound._rateSeek = 0;
              sound._paused = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (!sound._node.bufferSource) {
                    continue;
                  }
                  if (typeof sound._node.bufferSource.stop === "undefined") {
                    sound._node.bufferSource.noteOff(0);
                  } else {
                    sound._node.bufferSource.stop(0);
                  }
                  self._cleanBuffer(sound._node);
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.pause();
                }
              }
            }
            if (!arguments[1]) {
              self._emit("pause", sound ? sound._id : null);
            }
          }
          return self;
        },
        /**
         * Stop playback and reset to start.
         * @param  {Number} id The sound ID (empty to stop all in group).
         * @param  {Boolean} internal Internal Use: true prevents event firing.
         * @return {Howl}
         */
        stop: function(id, internal) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "stop",
              action: function() {
                self.stop(id);
              }
            });
            return self;
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            self._clearTimer(ids[i]);
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._seek = sound._start || 0;
              sound._rateSeek = 0;
              sound._paused = true;
              sound._ended = true;
              self._stopFade(ids[i]);
              if (sound._node) {
                if (self._webAudio) {
                  if (sound._node.bufferSource) {
                    if (typeof sound._node.bufferSource.stop === "undefined") {
                      sound._node.bufferSource.noteOff(0);
                    } else {
                      sound._node.bufferSource.stop(0);
                    }
                    self._cleanBuffer(sound._node);
                  }
                } else if (!isNaN(sound._node.duration) || sound._node.duration === Infinity) {
                  sound._node.currentTime = sound._start || 0;
                  sound._node.pause();
                  if (sound._node.duration === Infinity) {
                    self._clearSound(sound._node);
                  }
                }
              }
              if (!internal) {
                self._emit("stop", sound._id);
              }
            }
          }
          return self;
        },
        /**
         * Mute/unmute a single sound or all sounds in this Howl group.
         * @param  {Boolean} muted Set to true to mute and false to unmute.
         * @param  {Number} id    The sound ID to update (omit to mute/unmute all).
         * @return {Howl}
         */
        mute: function(muted, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "mute",
              action: function() {
                self.mute(muted, id);
              }
            });
            return self;
          }
          if (typeof id === "undefined") {
            if (typeof muted === "boolean") {
              self._muted = muted;
            } else {
              return self._muted;
            }
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              sound._muted = muted;
              if (sound._interval) {
                self._stopFade(sound._id);
              }
              if (self._webAudio && sound._node) {
                sound._node.gain.setValueAtTime(muted ? 0 : sound._volume, Howler3.ctx.currentTime);
              } else if (sound._node) {
                sound._node.muted = Howler3._muted ? true : muted;
              }
              self._emit("mute", sound._id);
            }
          }
          return self;
        },
        /**
         * Get/set the volume of this sound or of the Howl group. This method can optionally take 0, 1 or 2 arguments.
         *   volume() -> Returns the group's volume value.
         *   volume(id) -> Returns the sound id's current volume.
         *   volume(vol) -> Sets the volume of all sounds in this Howl group.
         *   volume(vol, id) -> Sets the volume of passed sound id.
         * @return {Howl/Number} Returns self or current volume.
         */
        volume: function() {
          var self = this;
          var args = arguments;
          var vol, id;
          if (args.length === 0) {
            return self._volume;
          } else if (args.length === 1 || args.length === 2 && typeof args[1] === "undefined") {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              vol = parseFloat(args[0]);
            }
          } else if (args.length >= 2) {
            vol = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof vol !== "undefined" && vol >= 0 && vol <= 1) {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "volume",
                action: function() {
                  self.volume.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._volume = vol;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                sound._volume = vol;
                if (!args[2]) {
                  self._stopFade(id[i]);
                }
                if (self._webAudio && sound._node && !sound._muted) {
                  sound._node.gain.setValueAtTime(vol, Howler3.ctx.currentTime);
                } else if (sound._node && !sound._muted) {
                  sound._node.volume = vol * Howler3.volume();
                }
                self._emit("volume", sound._id);
              }
            }
          } else {
            sound = id ? self._soundById(id) : self._sounds[0];
            return sound ? sound._volume : 0;
          }
          return self;
        },
        /**
         * Fade a currently playing sound between two volumes (if no id is passed, all sounds will fade).
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id (omit to fade all sounds).
         * @return {Howl}
         */
        fade: function(from, to, len, id) {
          var self = this;
          if (self._state !== "loaded" || self._playLock) {
            self._queue.push({
              event: "fade",
              action: function() {
                self.fade(from, to, len, id);
              }
            });
            return self;
          }
          from = Math.min(Math.max(0, parseFloat(from)), 1);
          to = Math.min(Math.max(0, parseFloat(to)), 1);
          len = parseFloat(len);
          self.volume(from, id);
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            var sound = self._soundById(ids[i]);
            if (sound) {
              if (!id) {
                self._stopFade(ids[i]);
              }
              if (self._webAudio && !sound._muted) {
                var currentTime = Howler3.ctx.currentTime;
                var end = currentTime + len / 1e3;
                sound._volume = from;
                sound._node.gain.setValueAtTime(from, currentTime);
                sound._node.gain.linearRampToValueAtTime(to, end);
              }
              self._startFadeInterval(sound, from, to, len, ids[i], typeof id === "undefined");
            }
          }
          return self;
        },
        /**
         * Starts the internal interval to fade a sound.
         * @param  {Object} sound Reference to sound to fade.
         * @param  {Number} from The value to fade from (0.0 to 1.0).
         * @param  {Number} to   The volume to fade to (0.0 to 1.0).
         * @param  {Number} len  Time in milliseconds to fade.
         * @param  {Number} id   The sound id to fade.
         * @param  {Boolean} isGroup   If true, set the volume on the group.
         */
        _startFadeInterval: function(sound, from, to, len, id, isGroup) {
          var self = this;
          var vol = from;
          var diff = to - from;
          var steps = Math.abs(diff / 0.01);
          var stepLen = Math.max(4, steps > 0 ? len / steps : len);
          var lastTick = Date.now();
          sound._fadeTo = to;
          sound._interval = setInterval(function() {
            var tick = (Date.now() - lastTick) / len;
            lastTick = Date.now();
            vol += diff * tick;
            vol = Math.round(vol * 100) / 100;
            if (diff < 0) {
              vol = Math.max(to, vol);
            } else {
              vol = Math.min(to, vol);
            }
            if (self._webAudio) {
              sound._volume = vol;
            } else {
              self.volume(vol, sound._id, true);
            }
            if (isGroup) {
              self._volume = vol;
            }
            if (to < from && vol <= to || to > from && vol >= to) {
              clearInterval(sound._interval);
              sound._interval = null;
              sound._fadeTo = null;
              self.volume(to, sound._id);
              self._emit("fade", sound._id);
            }
          }, stepLen);
        },
        /**
         * Internal method that stops the currently playing fade when
         * a new fade starts, volume is changed or the sound is stopped.
         * @param  {Number} id The sound id.
         * @return {Howl}
         */
        _stopFade: function(id) {
          var self = this;
          var sound = self._soundById(id);
          if (sound && sound._interval) {
            if (self._webAudio) {
              sound._node.gain.cancelScheduledValues(Howler3.ctx.currentTime);
            }
            clearInterval(sound._interval);
            sound._interval = null;
            self.volume(sound._fadeTo, id);
            sound._fadeTo = null;
            self._emit("fade", id);
          }
          return self;
        },
        /**
         * Get/set the loop parameter on a sound. This method can optionally take 0, 1 or 2 arguments.
         *   loop() -> Returns the group's loop value.
         *   loop(id) -> Returns the sound id's loop value.
         *   loop(loop) -> Sets the loop value for all sounds in this Howl group.
         *   loop(loop, id) -> Sets the loop value of passed sound id.
         * @return {Howl/Boolean} Returns self or current loop value.
         */
        loop: function() {
          var self = this;
          var args = arguments;
          var loop, id, sound;
          if (args.length === 0) {
            return self._loop;
          } else if (args.length === 1) {
            if (typeof args[0] === "boolean") {
              loop = args[0];
              self._loop = loop;
            } else {
              sound = self._soundById(parseInt(args[0], 10));
              return sound ? sound._loop : false;
            }
          } else if (args.length === 2) {
            loop = args[0];
            id = parseInt(args[1], 10);
          }
          var ids = self._getSoundIds(id);
          for (var i = 0; i < ids.length; i++) {
            sound = self._soundById(ids[i]);
            if (sound) {
              sound._loop = loop;
              if (self._webAudio && sound._node && sound._node.bufferSource) {
                sound._node.bufferSource.loop = loop;
                if (loop) {
                  sound._node.bufferSource.loopStart = sound._start || 0;
                  sound._node.bufferSource.loopEnd = sound._stop;
                  if (self.playing(ids[i])) {
                    self.pause(ids[i], true);
                    self.play(ids[i], true);
                  }
                }
              }
            }
          }
          return self;
        },
        /**
         * Get/set the playback rate of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   rate() -> Returns the first sound node's current playback rate.
         *   rate(id) -> Returns the sound id's current playback rate.
         *   rate(rate) -> Sets the playback rate of all sounds in this Howl group.
         *   rate(rate, id) -> Sets the playback rate of passed sound id.
         * @return {Howl/Number} Returns self or the current playback rate.
         */
        rate: function() {
          var self = this;
          var args = arguments;
          var rate, id;
          if (args.length === 0) {
            id = self._sounds[0]._id;
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else {
              rate = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            rate = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          var sound;
          if (typeof rate === "number") {
            if (self._state !== "loaded" || self._playLock) {
              self._queue.push({
                event: "rate",
                action: function() {
                  self.rate.apply(self, args);
                }
              });
              return self;
            }
            if (typeof id === "undefined") {
              self._rate = rate;
            }
            id = self._getSoundIds(id);
            for (var i = 0; i < id.length; i++) {
              sound = self._soundById(id[i]);
              if (sound) {
                if (self.playing(id[i])) {
                  sound._rateSeek = self.seek(id[i]);
                  sound._playStart = self._webAudio ? Howler3.ctx.currentTime : sound._playStart;
                }
                sound._rate = rate;
                if (self._webAudio && sound._node && sound._node.bufferSource) {
                  sound._node.bufferSource.playbackRate.setValueAtTime(rate, Howler3.ctx.currentTime);
                } else if (sound._node) {
                  sound._node.playbackRate = rate;
                }
                var seek = self.seek(id[i]);
                var duration = (self._sprite[sound._sprite][0] + self._sprite[sound._sprite][1]) / 1e3 - seek;
                var timeout = duration * 1e3 / Math.abs(sound._rate);
                if (self._endTimers[id[i]] || !sound._paused) {
                  self._clearTimer(id[i]);
                  self._endTimers[id[i]] = setTimeout(self._ended.bind(self, sound), timeout);
                }
                self._emit("rate", sound._id);
              }
            }
          } else {
            sound = self._soundById(id);
            return sound ? sound._rate : self._rate;
          }
          return self;
        },
        /**
         * Get/set the seek position of a sound. This method can optionally take 0, 1 or 2 arguments.
         *   seek() -> Returns the first sound node's current seek position.
         *   seek(id) -> Returns the sound id's current seek position.
         *   seek(seek) -> Sets the seek position of the first sound node.
         *   seek(seek, id) -> Sets the seek position of passed sound id.
         * @return {Howl/Number} Returns self or the current seek position.
         */
        seek: function() {
          var self = this;
          var args = arguments;
          var seek, id;
          if (args.length === 0) {
            if (self._sounds.length) {
              id = self._sounds[0]._id;
            }
          } else if (args.length === 1) {
            var ids = self._getSoundIds();
            var index = ids.indexOf(args[0]);
            if (index >= 0) {
              id = parseInt(args[0], 10);
            } else if (self._sounds.length) {
              id = self._sounds[0]._id;
              seek = parseFloat(args[0]);
            }
          } else if (args.length === 2) {
            seek = parseFloat(args[0]);
            id = parseInt(args[1], 10);
          }
          if (typeof id === "undefined") {
            return 0;
          }
          if (typeof seek === "number" && (self._state !== "loaded" || self._playLock)) {
            self._queue.push({
              event: "seek",
              action: function() {
                self.seek.apply(self, args);
              }
            });
            return self;
          }
          var sound = self._soundById(id);
          if (sound) {
            if (typeof seek === "number" && seek >= 0) {
              var playing = self.playing(id);
              if (playing) {
                self.pause(id, true);
              }
              sound._seek = seek;
              sound._ended = false;
              self._clearTimer(id);
              if (!self._webAudio && sound._node && !isNaN(sound._node.duration)) {
                sound._node.currentTime = seek;
              }
              var seekAndEmit = function() {
                if (playing) {
                  self.play(id, true);
                }
                self._emit("seek", id);
              };
              if (playing && !self._webAudio) {
                var emitSeek = function() {
                  if (!self._playLock) {
                    seekAndEmit();
                  } else {
                    setTimeout(emitSeek, 0);
                  }
                };
                setTimeout(emitSeek, 0);
              } else {
                seekAndEmit();
              }
            } else {
              if (self._webAudio) {
                var realTime = self.playing(id) ? Howler3.ctx.currentTime - sound._playStart : 0;
                var rateSeek = sound._rateSeek ? sound._rateSeek - sound._seek : 0;
                return sound._seek + (rateSeek + realTime * Math.abs(sound._rate));
              } else {
                return sound._node.currentTime;
              }
            }
          }
          return self;
        },
        /**
         * Check if a specific sound is currently playing or not (if id is provided), or check if at least one of the sounds in the group is playing or not.
         * @param  {Number}  id The sound id to check. If none is passed, the whole sound group is checked.
         * @return {Boolean} True if playing and false if not.
         */
        playing: function(id) {
          var self = this;
          if (typeof id === "number") {
            var sound = self._soundById(id);
            return sound ? !sound._paused : false;
          }
          for (var i = 0; i < self._sounds.length; i++) {
            if (!self._sounds[i]._paused) {
              return true;
            }
          }
          return false;
        },
        /**
         * Get the duration of this sound. Passing a sound id will return the sprite duration.
         * @param  {Number} id The sound id to check. If none is passed, return full source duration.
         * @return {Number} Audio duration in seconds.
         */
        duration: function(id) {
          var self = this;
          var duration = self._duration;
          var sound = self._soundById(id);
          if (sound) {
            duration = self._sprite[sound._sprite][1] / 1e3;
          }
          return duration;
        },
        /**
         * Returns the current loaded state of this Howl.
         * @return {String} 'unloaded', 'loading', 'loaded'
         */
        state: function() {
          return this._state;
        },
        /**
         * Unload and destroy the current Howl object.
         * This will immediately stop all sound instances attached to this group.
         */
        unload: function() {
          var self = this;
          var sounds = self._sounds;
          for (var i = 0; i < sounds.length; i++) {
            if (!sounds[i]._paused) {
              self.stop(sounds[i]._id);
            }
            if (!self._webAudio) {
              self._clearSound(sounds[i]._node);
              sounds[i]._node.removeEventListener("error", sounds[i]._errorFn, false);
              sounds[i]._node.removeEventListener(Howler3._canPlayEvent, sounds[i]._loadFn, false);
              sounds[i]._node.removeEventListener("ended", sounds[i]._endFn, false);
              Howler3._releaseHtml5Audio(sounds[i]._node);
            }
            delete sounds[i]._node;
            self._clearTimer(sounds[i]._id);
          }
          var index = Howler3._howls.indexOf(self);
          if (index >= 0) {
            Howler3._howls.splice(index, 1);
          }
          var remCache = true;
          for (i = 0; i < Howler3._howls.length; i++) {
            if (Howler3._howls[i]._src === self._src || self._src.indexOf(Howler3._howls[i]._src) >= 0) {
              remCache = false;
              break;
            }
          }
          if (cache && remCache) {
            delete cache[self._src];
          }
          Howler3.noAudio = false;
          self._state = "unloaded";
          self._sounds = [];
          self = null;
          return null;
        },
        /**
         * Listen to a custom event.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @param  {Number}   once  (INTERNAL) Marks event to fire only once.
         * @return {Howl}
         */
        on: function(event, fn, id, once) {
          var self = this;
          var events = self["_on" + event];
          if (typeof fn === "function") {
            events.push(once ? { id, fn, once } : { id, fn });
          }
          return self;
        },
        /**
         * Remove a custom event. Call without parameters to remove all events.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to remove. Leave empty to remove all.
         * @param  {Number}   id    (optional) Only remove events for this sound.
         * @return {Howl}
         */
        off: function(event, fn, id) {
          var self = this;
          var events = self["_on" + event];
          var i = 0;
          if (typeof fn === "number") {
            id = fn;
            fn = null;
          }
          if (fn || id) {
            for (i = 0; i < events.length; i++) {
              var isId = id === events[i].id;
              if (fn === events[i].fn && isId || !fn && isId) {
                events.splice(i, 1);
                break;
              }
            }
          } else if (event) {
            self["_on" + event] = [];
          } else {
            var keys = Object.keys(self);
            for (i = 0; i < keys.length; i++) {
              if (keys[i].indexOf("_on") === 0 && Array.isArray(self[keys[i]])) {
                self[keys[i]] = [];
              }
            }
          }
          return self;
        },
        /**
         * Listen to a custom event and remove it once fired.
         * @param  {String}   event Event name.
         * @param  {Function} fn    Listener to call.
         * @param  {Number}   id    (optional) Only listen to events for this sound.
         * @return {Howl}
         */
        once: function(event, fn, id) {
          var self = this;
          self.on(event, fn, id, 1);
          return self;
        },
        /**
         * Emit all events of a specific type and pass the sound id.
         * @param  {String} event Event name.
         * @param  {Number} id    Sound ID.
         * @param  {Number} msg   Message to go with event.
         * @return {Howl}
         */
        _emit: function(event, id, msg) {
          var self = this;
          var events = self["_on" + event];
          for (var i = events.length - 1; i >= 0; i--) {
            if (!events[i].id || events[i].id === id || event === "load") {
              setTimeout(function(fn) {
                fn.call(this, id, msg);
              }.bind(self, events[i].fn), 0);
              if (events[i].once) {
                self.off(event, events[i].fn, events[i].id);
              }
            }
          }
          self._loadQueue(event);
          return self;
        },
        /**
         * Queue of actions initiated before the sound has loaded.
         * These will be called in sequence, with the next only firing
         * after the previous has finished executing (even if async like play).
         * @return {Howl}
         */
        _loadQueue: function(event) {
          var self = this;
          if (self._queue.length > 0) {
            var task = self._queue[0];
            if (task.event === event) {
              self._queue.shift();
              self._loadQueue();
            }
            if (!event) {
              task.action();
            }
          }
          return self;
        },
        /**
         * Fired when playback ends at the end of the duration.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _ended: function(sound) {
          var self = this;
          var sprite = sound._sprite;
          if (!self._webAudio && sound._node && !sound._node.paused && !sound._node.ended && sound._node.currentTime < sound._stop) {
            setTimeout(self._ended.bind(self, sound), 100);
            return self;
          }
          var loop = !!(sound._loop || self._sprite[sprite][2]);
          self._emit("end", sound._id);
          if (!self._webAudio && loop) {
            self.stop(sound._id, true).play(sound._id);
          }
          if (self._webAudio && loop) {
            self._emit("play", sound._id);
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            sound._playStart = Howler3.ctx.currentTime;
            var timeout = (sound._stop - sound._start) * 1e3 / Math.abs(sound._rate);
            self._endTimers[sound._id] = setTimeout(self._ended.bind(self, sound), timeout);
          }
          if (self._webAudio && !loop) {
            sound._paused = true;
            sound._ended = true;
            sound._seek = sound._start || 0;
            sound._rateSeek = 0;
            self._clearTimer(sound._id);
            self._cleanBuffer(sound._node);
            Howler3._autoSuspend();
          }
          if (!self._webAudio && !loop) {
            self.stop(sound._id, true);
          }
          return self;
        },
        /**
         * Clear the end timer for a sound playback.
         * @param  {Number} id The sound ID.
         * @return {Howl}
         */
        _clearTimer: function(id) {
          var self = this;
          if (self._endTimers[id]) {
            if (typeof self._endTimers[id] !== "function") {
              clearTimeout(self._endTimers[id]);
            } else {
              var sound = self._soundById(id);
              if (sound && sound._node) {
                sound._node.removeEventListener("ended", self._endTimers[id], false);
              }
            }
            delete self._endTimers[id];
          }
          return self;
        },
        /**
         * Return the sound identified by this ID, or return null.
         * @param  {Number} id Sound ID
         * @return {Object}    Sound object or null.
         */
        _soundById: function(id) {
          var self = this;
          for (var i = 0; i < self._sounds.length; i++) {
            if (id === self._sounds[i]._id) {
              return self._sounds[i];
            }
          }
          return null;
        },
        /**
         * Return an inactive sound from the pool or create a new one.
         * @return {Sound} Sound playback object.
         */
        _inactiveSound: function() {
          var self = this;
          self._drain();
          for (var i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              return self._sounds[i].reset();
            }
          }
          return new Sound2(self);
        },
        /**
         * Drain excess inactive sounds from the pool.
         */
        _drain: function() {
          var self = this;
          var limit = self._pool;
          var cnt = 0;
          var i = 0;
          if (self._sounds.length < limit) {
            return;
          }
          for (i = 0; i < self._sounds.length; i++) {
            if (self._sounds[i]._ended) {
              cnt++;
            }
          }
          for (i = self._sounds.length - 1; i >= 0; i--) {
            if (cnt <= limit) {
              return;
            }
            if (self._sounds[i]._ended) {
              if (self._webAudio && self._sounds[i]._node) {
                self._sounds[i]._node.disconnect(0);
              }
              self._sounds.splice(i, 1);
              cnt--;
            }
          }
        },
        /**
         * Get all ID's from the sounds pool.
         * @param  {Number} id Only return one ID if one is passed.
         * @return {Array}    Array of IDs.
         */
        _getSoundIds: function(id) {
          var self = this;
          if (typeof id === "undefined") {
            var ids = [];
            for (var i = 0; i < self._sounds.length; i++) {
              ids.push(self._sounds[i]._id);
            }
            return ids;
          } else {
            return [id];
          }
        },
        /**
         * Load the sound back into the buffer source.
         * @param  {Sound} sound The sound object to work with.
         * @return {Howl}
         */
        _refreshBuffer: function(sound) {
          var self = this;
          sound._node.bufferSource = Howler3.ctx.createBufferSource();
          sound._node.bufferSource.buffer = cache[self._src];
          if (sound._panner) {
            sound._node.bufferSource.connect(sound._panner);
          } else {
            sound._node.bufferSource.connect(sound._node);
          }
          sound._node.bufferSource.loop = sound._loop;
          if (sound._loop) {
            sound._node.bufferSource.loopStart = sound._start || 0;
            sound._node.bufferSource.loopEnd = sound._stop || 0;
          }
          sound._node.bufferSource.playbackRate.setValueAtTime(sound._rate, Howler3.ctx.currentTime);
          return self;
        },
        /**
         * Prevent memory leaks by cleaning up the buffer source after playback.
         * @param  {Object} node Sound's audio node containing the buffer source.
         * @return {Howl}
         */
        _cleanBuffer: function(node) {
          var self = this;
          var isIOS = Howler3._navigator && Howler3._navigator.vendor.indexOf("Apple") >= 0;
          if (!node.bufferSource) {
            return self;
          }
          if (Howler3._scratchBuffer && node.bufferSource) {
            node.bufferSource.onended = null;
            node.bufferSource.disconnect(0);
            if (isIOS) {
              try {
                node.bufferSource.buffer = Howler3._scratchBuffer;
              } catch (e) {
              }
            }
          }
          node.bufferSource = null;
          return self;
        },
        /**
         * Set the source to a 0-second silence to stop any downloading (except in IE).
         * @param  {Object} node Audio node to clear.
         */
        _clearSound: function(node) {
          var checkIE = /MSIE |Trident\//.test(Howler3._navigator && Howler3._navigator.userAgent);
          if (!checkIE) {
            node.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
          }
        }
      };
      var Sound2 = function(howl) {
        this._parent = howl;
        this.init();
      };
      Sound2.prototype = {
        /**
         * Initialize a new Sound object.
         * @return {Sound}
         */
        init: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          parent._sounds.push(self);
          self.create();
          return self;
        },
        /**
         * Create and setup a new sound object, whether HTML5 Audio or Web Audio.
         * @return {Sound}
         */
        create: function() {
          var self = this;
          var parent = self._parent;
          var volume = Howler3._muted || self._muted || self._parent._muted ? 0 : self._volume;
          if (parent._webAudio) {
            self._node = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
            self._node.gain.setValueAtTime(volume, Howler3.ctx.currentTime);
            self._node.paused = true;
            self._node.connect(Howler3.masterGain);
          } else if (!Howler3.noAudio) {
            self._node = Howler3._obtainHtml5Audio();
            self._errorFn = self._errorListener.bind(self);
            self._node.addEventListener("error", self._errorFn, false);
            self._loadFn = self._loadListener.bind(self);
            self._node.addEventListener(Howler3._canPlayEvent, self._loadFn, false);
            self._endFn = self._endListener.bind(self);
            self._node.addEventListener("ended", self._endFn, false);
            self._node.src = parent._src;
            self._node.preload = parent._preload === true ? "auto" : parent._preload;
            self._node.volume = volume * Howler3.volume();
            self._node.load();
          }
          return self;
        },
        /**
         * Reset the parameters of this sound to the original state (for recycle).
         * @return {Sound}
         */
        reset: function() {
          var self = this;
          var parent = self._parent;
          self._muted = parent._muted;
          self._loop = parent._loop;
          self._volume = parent._volume;
          self._rate = parent._rate;
          self._seek = 0;
          self._rateSeek = 0;
          self._paused = true;
          self._ended = true;
          self._sprite = "__default";
          self._id = ++Howler3._counter;
          return self;
        },
        /**
         * HTML5 Audio error listener callback.
         */
        _errorListener: function() {
          var self = this;
          self._parent._emit("loaderror", self._id, self._node.error ? self._node.error.code : 0);
          self._node.removeEventListener("error", self._errorFn, false);
        },
        /**
         * HTML5 Audio canplaythrough listener callback.
         */
        _loadListener: function() {
          var self = this;
          var parent = self._parent;
          parent._duration = Math.ceil(self._node.duration * 10) / 10;
          if (Object.keys(parent._sprite).length === 0) {
            parent._sprite = { __default: [0, parent._duration * 1e3] };
          }
          if (parent._state !== "loaded") {
            parent._state = "loaded";
            parent._emit("load");
            parent._loadQueue();
          }
          self._node.removeEventListener(Howler3._canPlayEvent, self._loadFn, false);
        },
        /**
         * HTML5 Audio ended listener callback.
         */
        _endListener: function() {
          var self = this;
          var parent = self._parent;
          if (parent._duration === Infinity) {
            parent._duration = Math.ceil(self._node.duration * 10) / 10;
            if (parent._sprite.__default[1] === Infinity) {
              parent._sprite.__default[1] = parent._duration * 1e3;
            }
            parent._ended(self);
          }
          self._node.removeEventListener("ended", self._endFn, false);
        }
      };
      var cache = {};
      var loadBuffer = function(self) {
        var url = self._src;
        if (cache[url]) {
          self._duration = cache[url].duration;
          loadSound(self);
          return;
        }
        if (/^data:[^;]+;base64,/.test(url)) {
          var data = atob(url.split(",")[1]);
          var dataView = new Uint8Array(data.length);
          for (var i = 0; i < data.length; ++i) {
            dataView[i] = data.charCodeAt(i);
          }
          decodeAudioData(dataView.buffer, self);
        } else {
          var xhr = new XMLHttpRequest();
          xhr.open(self._xhr.method, url, true);
          xhr.withCredentials = self._xhr.withCredentials;
          xhr.responseType = "arraybuffer";
          if (self._xhr.headers) {
            Object.keys(self._xhr.headers).forEach(function(key) {
              xhr.setRequestHeader(key, self._xhr.headers[key]);
            });
          }
          xhr.onload = function() {
            var code = (xhr.status + "")[0];
            if (code !== "0" && code !== "2" && code !== "3") {
              self._emit("loaderror", null, "Failed loading audio file with status: " + xhr.status + ".");
              return;
            }
            decodeAudioData(xhr.response, self);
          };
          xhr.onerror = function() {
            if (self._webAudio) {
              self._html5 = true;
              self._webAudio = false;
              self._sounds = [];
              delete cache[url];
              self.load();
            }
          };
          safeXhrSend(xhr);
        }
      };
      var safeXhrSend = function(xhr) {
        try {
          xhr.send();
        } catch (e) {
          xhr.onerror();
        }
      };
      var decodeAudioData = function(arraybuffer, self) {
        var error = function() {
          self._emit("loaderror", null, "Decoding audio data failed.");
        };
        var success = function(buffer) {
          if (buffer && self._sounds.length > 0) {
            cache[self._src] = buffer;
            loadSound(self, buffer);
          } else {
            error();
          }
        };
        if (typeof Promise !== "undefined" && Howler3.ctx.decodeAudioData.length === 1) {
          Howler3.ctx.decodeAudioData(arraybuffer).then(success).catch(error);
        } else {
          Howler3.ctx.decodeAudioData(arraybuffer, success, error);
        }
      };
      var loadSound = function(self, buffer) {
        if (buffer && !self._duration) {
          self._duration = buffer.duration;
        }
        if (Object.keys(self._sprite).length === 0) {
          self._sprite = { __default: [0, self._duration * 1e3] };
        }
        if (self._state !== "loaded") {
          self._state = "loaded";
          self._emit("load");
          self._loadQueue();
        }
      };
      var setupAudioContext = function() {
        if (!Howler3.usingWebAudio) {
          return;
        }
        try {
          if (typeof AudioContext !== "undefined") {
            Howler3.ctx = new AudioContext();
          } else if (typeof webkitAudioContext !== "undefined") {
            Howler3.ctx = new webkitAudioContext();
          } else {
            Howler3.usingWebAudio = false;
          }
        } catch (e) {
          Howler3.usingWebAudio = false;
        }
        if (!Howler3.ctx) {
          Howler3.usingWebAudio = false;
        }
        var iOS = /iP(hone|od|ad)/.test(Howler3._navigator && Howler3._navigator.platform);
        var appVersion = Howler3._navigator && Howler3._navigator.appVersion.match(/OS (\d+)_(\d+)_?(\d+)?/);
        var version = appVersion ? parseInt(appVersion[1], 10) : null;
        if (iOS && version && version < 9) {
          var safari = /safari/.test(Howler3._navigator && Howler3._navigator.userAgent.toLowerCase());
          if (Howler3._navigator && !safari) {
            Howler3.usingWebAudio = false;
          }
        }
        if (Howler3.usingWebAudio) {
          Howler3.masterGain = typeof Howler3.ctx.createGain === "undefined" ? Howler3.ctx.createGainNode() : Howler3.ctx.createGain();
          Howler3.masterGain.gain.setValueAtTime(Howler3._muted ? 0 : Howler3._volume, Howler3.ctx.currentTime);
          Howler3.masterGain.connect(Howler3.ctx.destination);
        }
        Howler3._setup();
      };
      if (typeof define === "function" && define.amd) {
        define([], function() {
          return {
            Howler: Howler3,
            Howl: Howl3
          };
        });
      }
      if (typeof exports !== "undefined") {
        exports.Howler = Howler3;
        exports.Howl = Howl3;
      }
      if (typeof global !== "undefined") {
        global.HowlerGlobal = HowlerGlobal2;
        global.Howler = Howler3;
        global.Howl = Howl3;
        global.Sound = Sound2;
      } else if (typeof window !== "undefined") {
        window.HowlerGlobal = HowlerGlobal2;
        window.Howler = Howler3;
        window.Howl = Howl3;
        window.Sound = Sound2;
      }
    })();
    (function() {
      "use strict";
      HowlerGlobal.prototype._pos = [0, 0, 0];
      HowlerGlobal.prototype._orientation = [0, 0, -1, 0, 1, 0];
      HowlerGlobal.prototype.stereo = function(pan) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        for (var i = self._howls.length - 1; i >= 0; i--) {
          self._howls[i].stereo(pan);
        }
        return self;
      };
      HowlerGlobal.prototype.pos = function(x, y, z) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        y = typeof y !== "number" ? self._pos[1] : y;
        z = typeof z !== "number" ? self._pos[2] : z;
        if (typeof x === "number") {
          self._pos = [x, y, z];
          if (typeof self.ctx.listener.positionX !== "undefined") {
            self.ctx.listener.positionX.setTargetAtTime(self._pos[0], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionY.setTargetAtTime(self._pos[1], Howler.ctx.currentTime, 0.1);
            self.ctx.listener.positionZ.setTargetAtTime(self._pos[2], Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setPosition(self._pos[0], self._pos[1], self._pos[2]);
          }
        } else {
          return self._pos;
        }
        return self;
      };
      HowlerGlobal.prototype.orientation = function(x, y, z, xUp, yUp, zUp) {
        var self = this;
        if (!self.ctx || !self.ctx.listener) {
          return self;
        }
        var or = self._orientation;
        y = typeof y !== "number" ? or[1] : y;
        z = typeof z !== "number" ? or[2] : z;
        xUp = typeof xUp !== "number" ? or[3] : xUp;
        yUp = typeof yUp !== "number" ? or[4] : yUp;
        zUp = typeof zUp !== "number" ? or[5] : zUp;
        if (typeof x === "number") {
          self._orientation = [x, y, z, xUp, yUp, zUp];
          if (typeof self.ctx.listener.forwardX !== "undefined") {
            self.ctx.listener.forwardX.setTargetAtTime(x, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardY.setTargetAtTime(y, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.forwardZ.setTargetAtTime(z, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upX.setTargetAtTime(xUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upY.setTargetAtTime(yUp, Howler.ctx.currentTime, 0.1);
            self.ctx.listener.upZ.setTargetAtTime(zUp, Howler.ctx.currentTime, 0.1);
          } else {
            self.ctx.listener.setOrientation(x, y, z, xUp, yUp, zUp);
          }
        } else {
          return or;
        }
        return self;
      };
      Howl.prototype.init = /* @__PURE__ */ (function(_super) {
        return function(o) {
          var self = this;
          self._orientation = o.orientation || [1, 0, 0];
          self._stereo = o.stereo || null;
          self._pos = o.pos || null;
          self._pannerAttr = {
            coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : 360,
            coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : 360,
            coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : 0,
            distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : "inverse",
            maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : 1e4,
            panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : "HRTF",
            refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : 1,
            rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : 1
          };
          self._onstereo = o.onstereo ? [{ fn: o.onstereo }] : [];
          self._onpos = o.onpos ? [{ fn: o.onpos }] : [];
          self._onorientation = o.onorientation ? [{ fn: o.onorientation }] : [];
          return _super.call(this, o);
        };
      })(Howl.prototype.init);
      Howl.prototype.stereo = function(pan, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "stereo",
            action: function() {
              self.stereo(pan, id);
            }
          });
          return self;
        }
        var pannerType = typeof Howler.ctx.createStereoPanner === "undefined" ? "spatial" : "stereo";
        if (typeof id === "undefined") {
          if (typeof pan === "number") {
            self._stereo = pan;
            self._pos = [pan, 0, 0];
          } else {
            return self._stereo;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof pan === "number") {
              sound._stereo = pan;
              sound._pos = [pan, 0, 0];
              if (sound._node) {
                sound._pannerAttr.panningModel = "equalpower";
                if (!sound._panner || !sound._panner.pan) {
                  setupPanner(sound, pannerType);
                }
                if (pannerType === "spatial") {
                  if (typeof sound._panner.positionX !== "undefined") {
                    sound._panner.positionX.setValueAtTime(pan, Howler.ctx.currentTime);
                    sound._panner.positionY.setValueAtTime(0, Howler.ctx.currentTime);
                    sound._panner.positionZ.setValueAtTime(0, Howler.ctx.currentTime);
                  } else {
                    sound._panner.setPosition(pan, 0, 0);
                  }
                } else {
                  sound._panner.pan.setValueAtTime(pan, Howler.ctx.currentTime);
                }
              }
              self._emit("stereo", sound._id);
            } else {
              return sound._stereo;
            }
          }
        }
        return self;
      };
      Howl.prototype.pos = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "pos",
            action: function() {
              self.pos(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? 0 : y;
        z = typeof z !== "number" ? -0.5 : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._pos = [x, y, z];
          } else {
            return self._pos;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._pos = [x, y, z];
              if (sound._node) {
                if (!sound._panner || sound._panner.pan) {
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.positionX !== "undefined") {
                  sound._panner.positionX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.positionY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.positionZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setPosition(x, y, z);
                }
              }
              self._emit("pos", sound._id);
            } else {
              return sound._pos;
            }
          }
        }
        return self;
      };
      Howl.prototype.orientation = function(x, y, z, id) {
        var self = this;
        if (!self._webAudio) {
          return self;
        }
        if (self._state !== "loaded") {
          self._queue.push({
            event: "orientation",
            action: function() {
              self.orientation(x, y, z, id);
            }
          });
          return self;
        }
        y = typeof y !== "number" ? self._orientation[1] : y;
        z = typeof z !== "number" ? self._orientation[2] : z;
        if (typeof id === "undefined") {
          if (typeof x === "number") {
            self._orientation = [x, y, z];
          } else {
            return self._orientation;
          }
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          var sound = self._soundById(ids[i]);
          if (sound) {
            if (typeof x === "number") {
              sound._orientation = [x, y, z];
              if (sound._node) {
                if (!sound._panner) {
                  if (!sound._pos) {
                    sound._pos = self._pos || [0, 0, -0.5];
                  }
                  setupPanner(sound, "spatial");
                }
                if (typeof sound._panner.orientationX !== "undefined") {
                  sound._panner.orientationX.setValueAtTime(x, Howler.ctx.currentTime);
                  sound._panner.orientationY.setValueAtTime(y, Howler.ctx.currentTime);
                  sound._panner.orientationZ.setValueAtTime(z, Howler.ctx.currentTime);
                } else {
                  sound._panner.setOrientation(x, y, z);
                }
              }
              self._emit("orientation", sound._id);
            } else {
              return sound._orientation;
            }
          }
        }
        return self;
      };
      Howl.prototype.pannerAttr = function() {
        var self = this;
        var args = arguments;
        var o, id, sound;
        if (!self._webAudio) {
          return self;
        }
        if (args.length === 0) {
          return self._pannerAttr;
        } else if (args.length === 1) {
          if (typeof args[0] === "object") {
            o = args[0];
            if (typeof id === "undefined") {
              if (!o.pannerAttr) {
                o.pannerAttr = {
                  coneInnerAngle: o.coneInnerAngle,
                  coneOuterAngle: o.coneOuterAngle,
                  coneOuterGain: o.coneOuterGain,
                  distanceModel: o.distanceModel,
                  maxDistance: o.maxDistance,
                  refDistance: o.refDistance,
                  rolloffFactor: o.rolloffFactor,
                  panningModel: o.panningModel
                };
              }
              self._pannerAttr = {
                coneInnerAngle: typeof o.pannerAttr.coneInnerAngle !== "undefined" ? o.pannerAttr.coneInnerAngle : self._coneInnerAngle,
                coneOuterAngle: typeof o.pannerAttr.coneOuterAngle !== "undefined" ? o.pannerAttr.coneOuterAngle : self._coneOuterAngle,
                coneOuterGain: typeof o.pannerAttr.coneOuterGain !== "undefined" ? o.pannerAttr.coneOuterGain : self._coneOuterGain,
                distanceModel: typeof o.pannerAttr.distanceModel !== "undefined" ? o.pannerAttr.distanceModel : self._distanceModel,
                maxDistance: typeof o.pannerAttr.maxDistance !== "undefined" ? o.pannerAttr.maxDistance : self._maxDistance,
                refDistance: typeof o.pannerAttr.refDistance !== "undefined" ? o.pannerAttr.refDistance : self._refDistance,
                rolloffFactor: typeof o.pannerAttr.rolloffFactor !== "undefined" ? o.pannerAttr.rolloffFactor : self._rolloffFactor,
                panningModel: typeof o.pannerAttr.panningModel !== "undefined" ? o.pannerAttr.panningModel : self._panningModel
              };
            }
          } else {
            sound = self._soundById(parseInt(args[0], 10));
            return sound ? sound._pannerAttr : self._pannerAttr;
          }
        } else if (args.length === 2) {
          o = args[0];
          id = parseInt(args[1], 10);
        }
        var ids = self._getSoundIds(id);
        for (var i = 0; i < ids.length; i++) {
          sound = self._soundById(ids[i]);
          if (sound) {
            var pa = sound._pannerAttr;
            pa = {
              coneInnerAngle: typeof o.coneInnerAngle !== "undefined" ? o.coneInnerAngle : pa.coneInnerAngle,
              coneOuterAngle: typeof o.coneOuterAngle !== "undefined" ? o.coneOuterAngle : pa.coneOuterAngle,
              coneOuterGain: typeof o.coneOuterGain !== "undefined" ? o.coneOuterGain : pa.coneOuterGain,
              distanceModel: typeof o.distanceModel !== "undefined" ? o.distanceModel : pa.distanceModel,
              maxDistance: typeof o.maxDistance !== "undefined" ? o.maxDistance : pa.maxDistance,
              refDistance: typeof o.refDistance !== "undefined" ? o.refDistance : pa.refDistance,
              rolloffFactor: typeof o.rolloffFactor !== "undefined" ? o.rolloffFactor : pa.rolloffFactor,
              panningModel: typeof o.panningModel !== "undefined" ? o.panningModel : pa.panningModel
            };
            var panner = sound._panner;
            if (!panner) {
              if (!sound._pos) {
                sound._pos = self._pos || [0, 0, -0.5];
              }
              setupPanner(sound, "spatial");
              panner = sound._panner;
            }
            panner.coneInnerAngle = pa.coneInnerAngle;
            panner.coneOuterAngle = pa.coneOuterAngle;
            panner.coneOuterGain = pa.coneOuterGain;
            panner.distanceModel = pa.distanceModel;
            panner.maxDistance = pa.maxDistance;
            panner.refDistance = pa.refDistance;
            panner.rolloffFactor = pa.rolloffFactor;
            panner.panningModel = pa.panningModel;
          }
        }
        return self;
      };
      Sound.prototype.init = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          _super.call(this);
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          }
        };
      })(Sound.prototype.init);
      Sound.prototype.reset = /* @__PURE__ */ (function(_super) {
        return function() {
          var self = this;
          var parent = self._parent;
          self._orientation = parent._orientation;
          self._stereo = parent._stereo;
          self._pos = parent._pos;
          self._pannerAttr = parent._pannerAttr;
          if (self._stereo) {
            parent.stereo(self._stereo);
          } else if (self._pos) {
            parent.pos(self._pos[0], self._pos[1], self._pos[2], self._id);
          } else if (self._panner) {
            self._panner.disconnect(0);
            self._panner = void 0;
            parent._refreshBuffer(self);
          }
          return _super.call(this);
        };
      })(Sound.prototype.reset);
      var setupPanner = function(sound, type) {
        type = type || "spatial";
        if (type === "spatial") {
          sound._panner = Howler.ctx.createPanner();
          sound._panner.coneInnerAngle = sound._pannerAttr.coneInnerAngle;
          sound._panner.coneOuterAngle = sound._pannerAttr.coneOuterAngle;
          sound._panner.coneOuterGain = sound._pannerAttr.coneOuterGain;
          sound._panner.distanceModel = sound._pannerAttr.distanceModel;
          sound._panner.maxDistance = sound._pannerAttr.maxDistance;
          sound._panner.refDistance = sound._pannerAttr.refDistance;
          sound._panner.rolloffFactor = sound._pannerAttr.rolloffFactor;
          sound._panner.panningModel = sound._pannerAttr.panningModel;
          if (typeof sound._panner.positionX !== "undefined") {
            sound._panner.positionX.setValueAtTime(sound._pos[0], Howler.ctx.currentTime);
            sound._panner.positionY.setValueAtTime(sound._pos[1], Howler.ctx.currentTime);
            sound._panner.positionZ.setValueAtTime(sound._pos[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setPosition(sound._pos[0], sound._pos[1], sound._pos[2]);
          }
          if (typeof sound._panner.orientationX !== "undefined") {
            sound._panner.orientationX.setValueAtTime(sound._orientation[0], Howler.ctx.currentTime);
            sound._panner.orientationY.setValueAtTime(sound._orientation[1], Howler.ctx.currentTime);
            sound._panner.orientationZ.setValueAtTime(sound._orientation[2], Howler.ctx.currentTime);
          } else {
            sound._panner.setOrientation(sound._orientation[0], sound._orientation[1], sound._orientation[2]);
          }
        } else {
          sound._panner = Howler.ctx.createStereoPanner();
          sound._panner.pan.setValueAtTime(sound._stereo, Howler.ctx.currentTime);
        }
        sound._panner.connect(sound._node);
        if (!sound._paused) {
          sound._parent.pause(sound._id, true).play(sound._id, true);
        }
      };
    })();
  }
});

// src/main.ts
import * as THREE4 from "three";

// src/audio.ts
var import_howler = __toESM(require_howler());
var AudioManager = class {
  bgm = null;
  rainLoop = null;
  sfx = {};
  unlocked = false;
  muted = false;
  rainTargetVol = 0;
  rainCurrentVol = 0;
  lastImpactTime = 0;
  constructor() {
  }
  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    this.bgm = new import_howler.Howl({
      src: ["assets/audio/bgm_quarry.mp3"],
      loop: true,
      volume: 0.28
    });
    this.rainLoop = new import_howler.Howl({
      src: ["assets/audio/sfx_rain_loop.wav"],
      loop: true,
      volume: 0
    });
    const map = {
      impact_heavy: { src: "assets/audio/sfx_impact_heavy.wav", vol: 0.55 },
      impact_rock: { src: "assets/audio/sfx_impact_rock.wav", vol: 0.42 },
      impact_metal: { src: "assets/audio/sfx_impact_metal.wav", vol: 0.48 },
      shovel: { src: "assets/audio/sfx_shovel.wav", vol: 0.45 },
      wheelbarrow: { src: "assets/audio/sfx_wheelbarrow.wav", vol: 0.55 },
      launcher: { src: "assets/audio/sfx_launcher.wav", vol: 0.52 },
      cash: { src: "assets/audio/sfx_cash.wav", vol: 0.44 },
      upgrade: { src: "assets/audio/sfx_upgrade.wav", vol: 0.55 },
      click: { src: "assets/audio/sfx_click.wav", vol: 0.35 }
    };
    for (const [k, cfg] of Object.entries(map)) {
      this.sfx[k] = new import_howler.Howl({ src: [cfg.src], volume: cfg.vol });
    }
    import_howler.Howler.mute(this.muted);
    this.bgm.play();
    this.rainLoop.play();
  }
  isMuted() {
    return this.muted;
  }
  toggleMute() {
    this.muted = !this.muted;
    import_howler.Howler.mute(this.muted);
    return this.muted;
  }
  play(key, rateJitter = 0.08, volumeScale = 1) {
    if (!this.unlocked || this.muted) return;
    const howl = this.sfx[key];
    if (!howl) return;
    if (key === "impact_heavy" || key === "impact_rock" || key === "impact_metal") {
      const now = performance.now();
      if (now - this.lastImpactTime < 55) return;
      this.lastImpactTime = now;
    }
    const id = howl.play();
    const rate = 1 + (Math.random() * 2 - 1) * rateJitter;
    howl.rate(rate, id);
    if (volumeScale !== 1) {
      howl.volume(Math.min(1, howl.volume() * volumeScale), id);
    }
  }
  setRainIntensity(intensity) {
    this.rainTargetVol = Math.max(0, Math.min(1, intensity)) * 0.42;
  }
  update(dt) {
    if (!this.unlocked || !this.rainLoop) return;
    const diff = this.rainTargetVol - this.rainCurrentVol;
    if (Math.abs(diff) > 2e-3) {
      this.rainCurrentVol += diff * Math.min(1, dt * 2.5);
      this.rainLoop.volume(this.rainCurrentVol);
    }
  }
};

// src/types.ts
var MATERIALS = [
  {
    id: "topsoil",
    name: "Topsoil & Clay",
    description: "Basic quarry dirt clods. Cheap, abundant, and easy to shovel.",
    cost: 0,
    cashValue: 3,
    fillAmount: 1,
    color: 8081968,
    shape: "clod",
    scale: 0.42,
    soundType: "rock"
  },
  {
    id: "gravel",
    name: "Crushed Gravel",
    description: "Dense aggregate gravel deliveries. Packs down fast for higher payouts.",
    cost: 90,
    cashValue: 10,
    fillAmount: 1.8,
    color: 9147033,
    shape: "gravel",
    scale: 0.48,
    soundType: "rock"
  },
  {
    id: "limestone",
    name: "Quarry Limestone",
    description: "Chunky pale quarry boulders that thud deep into the pit floor.",
    cost: 280,
    cashValue: 24,
    fillAmount: 3.2,
    color: 13747368,
    shape: "rock",
    scale: 0.62,
    soundType: "heavy"
  },
  {
    id: "scrap_iron",
    name: "Scrap Iron & Girders",
    description: "Rusty steel I-beams and heavy salvage scrap with metallic clangs.",
    cost: 640,
    cashValue: 51,
    fillAmount: 5.5,
    color: 9063218,
    shape: "girder",
    scale: 0.72,
    soundType: "metal"
  },
  {
    id: "concrete",
    name: "Concrete Rubble",
    description: "Demolition slabs and broken highway blocks for huge pit volume.",
    cost: 1360,
    cashValue: 108,
    fillAmount: 9.5,
    color: 10659755,
    shape: "slab",
    scale: 0.8,
    soundType: "heavy"
  },
  {
    id: "ore_geode",
    name: "Raw Mineral Ore",
    description: "High-density glittering mineral boulders worth top site bonuses.",
    cost: 2800,
    cashValue: 248,
    fillAmount: 16,
    color: 4110537,
    shape: "ore",
    scale: 0.78,
    soundType: "heavy"
  }
];
var AUTOMATIONS = [
  {
    id: "chute_1",
    name: "Gravity Chute Bay",
    description: "Installs an automated rim chute that tips material into the pit.",
    baseCost: 220,
    costScale: 1.75,
    maxLevel: 5,
    baseDropsPerSec: 0.65,
    valueMultiplier: 1,
    bayIndex: 0,
    accentColor: 16098851
  },
  {
    id: "belt_2",
    name: "Sorting Conveyor Belt",
    description: "Motorized roller belt continuously feeding sorted gravel and stone.",
    baseCost: 340,
    costScale: 1.8,
    maxLevel: 5,
    baseDropsPerSec: 1.15,
    valueMultiplier: 1.25,
    bayIndex: 1,
    accentColor: 15105570
  },
  {
    id: "hopper_3",
    name: "Dual Hopper Loader",
    description: "Twin-bin quarry feeder pouring steady streams over the cliff.",
    baseCost: 840,
    costScale: 1.85,
    maxLevel: 5,
    baseDropsPerSec: 1.7,
    valueMultiplier: 1.5,
    bayIndex: 2,
    accentColor: 3721594
  },
  {
    id: "crane_4",
    name: "Heavy Dump Conveyor",
    description: "Reinforced industrial line dropping heavy rubble & iron salvage.",
    baseCost: 1900,
    costScale: 1.9,
    maxLevel: 5,
    baseDropsPerSec: 2.3,
    valueMultiplier: 1.9,
    bayIndex: 3,
    accentColor: 4891615
  },
  {
    id: "feeder_5",
    name: "Excavator Rim Feeder",
    description: "High-throughput sorting rig built for deep quarry operations.",
    baseCost: 4200,
    costScale: 1.95,
    maxLevel: 5,
    baseDropsPerSec: 3,
    valueMultiplier: 2.5,
    bayIndex: 4,
    accentColor: 14241615
  },
  {
    id: "mega_6",
    name: "Mega Quarry Line",
    description: "Top-tier automated sorting complex raining massive payouts nonstop.",
    baseCost: 9000,
    costScale: 2,
    maxLevel: 5,
    baseDropsPerSec: 4,
    valueMultiplier: 3.4,
    bayIndex: 5,
    accentColor: 12938480
  }
];
var TOOL_UPGRADES = [
  {
    id: "shovel",
    name: "Handheld Shovel",
    tierNames: ["Rusty Shovel", "Steel Spade", "Trench Scoop", "Hydraulic Shovel", "Quarry Auger"],
    description: "Fast scoops over the rim. Upgrades add more clods per swing and faster rhythm.",
    baseCost: 70,
    costScale: 2.1,
    maxLevel: 5,
    baseCooldown: 0.36,
    baseBatchCount: 2,
    baseSpeed: 10.5
  },
  {
    id: "wheelbarrow",
    name: "Junker Wheelbarrow",
    tierNames: ["Junker Barrow", "Steel Barrow", "Dual-Wheel Cart", "Motor Dump Cart", "Loader Bucket"],
    description: "Heaves a heavy avalanche of mixed debris into the pit in one dump.",
    baseCost: 130,
    costScale: 2.15,
    maxLevel: 5,
    baseCooldown: 0.85,
    baseBatchCount: 5,
    baseSpeed: 8.8
  },
  {
    id: "launcher",
    name: "Gravity Launcher",
    tierNames: ["Gravity Launcher", "Pneumatic Cannon", "Heavy Mortar", "Mag-Rail Chute", "Mass Driver"],
    description: "Fires high-value boulders & girders deep into the center of the pit.",
    baseCost: 190,
    costScale: 2.2,
    maxLevel: 5,
    baseCooldown: 0.62,
    baseBatchCount: 1,
    baseSpeed: 19.5
  }
];
var GEAR_UPGRADES = [
  {
    id: "rainGear",
    name: "All-Weather Grip Rig",
    description: "Reduces heavy rain slickness slowdown so you keep dropping fast in storms.",
    baseCost: 110,
    costScale: 2.2,
    maxLevel: 4
  },
  {
    id: "valueBoost",
    name: "Site Assay Contract",
    description: "Increases cash payout for every item hitting the pit floor by +25% per level.",
    baseCost: 320,
    costScale: 2.25,
    maxLevel: 5
  }
];
var DEFAULT_SAVE = {
  schemaVersion: 1,
  cash: 0,
  totalEarned: 0,
  pitTier: 1,
  pitFill: 0,
  pitCapacity: 260,
  itemsDropped: 0,
  unlockedMaterials: ["topsoil"],
  automationLevels: {},
  toolLevels: { shovel: 1, wheelbarrow: 1, launcher: 1 },
  gearLevels: { rainGear: 0, valueBoost: 0 },
  activeTool: "shovel"
};

// src/platform.ts
var SAVE_KEY = "abyss_tycoon_save_v1";
var memoryFallback = /* @__PURE__ */ new Map();
function safeLocalGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memoryFallback.get(key) ?? null;
  }
}
function safeLocalSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memoryFallback.set(key, value);
  }
}
function hydrateSave(raw) {
  if (!raw || typeof raw !== "object") {
    return structuredClone(DEFAULT_SAVE);
  }
  const obj = raw;
  const toolLevelsRaw = obj.toolLevels && typeof obj.toolLevels === "object" ? obj.toolLevels : {};
  const gearLevelsRaw = obj.gearLevels && typeof obj.gearLevels === "object" ? obj.gearLevels : {};
  const autoLevelsRaw = obj.automationLevels && typeof obj.automationLevels === "object" ? obj.automationLevels : {};
  const autoClean = {};
  for (const [k, v] of Object.entries(autoLevelsRaw)) {
    if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
      autoClean[k] = Math.min(10, Math.floor(v));
    }
  }
  const unlocked = Array.isArray(obj.unlockedMaterials) ? obj.unlockedMaterials.filter((x) => typeof x === "string") : ["topsoil"];
  if (!unlocked.includes("topsoil")) unlocked.unshift("topsoil");
  const activeTool = obj.activeTool === "shovel" || obj.activeTool === "wheelbarrow" || obj.activeTool === "launcher" ? obj.activeTool : "shovel";
  return {
    schemaVersion: 1,
    cash: typeof obj.cash === "number" && Number.isFinite(obj.cash) && obj.cash >= 0 ? obj.cash : 0,
    totalEarned: typeof obj.totalEarned === "number" && Number.isFinite(obj.totalEarned) && obj.totalEarned >= 0 ? obj.totalEarned : 0,
    pitTier: typeof obj.pitTier === "number" && Number.isFinite(obj.pitTier) && obj.pitTier >= 1 ? Math.floor(obj.pitTier) : 1,
    pitFill: typeof obj.pitFill === "number" && Number.isFinite(obj.pitFill) && obj.pitFill >= 0 ? obj.pitFill : 0,
    pitCapacity: typeof obj.pitCapacity === "number" && Number.isFinite(obj.pitCapacity) && obj.pitCapacity > 50 ? obj.pitCapacity : 260,
    itemsDropped: typeof obj.itemsDropped === "number" && Number.isFinite(obj.itemsDropped) && obj.itemsDropped >= 0 ? Math.floor(obj.itemsDropped) : 0,
    unlockedMaterials: unlocked,
    automationLevels: autoClean,
    toolLevels: {
      shovel: typeof toolLevelsRaw.shovel === "number" && Number.isFinite(toolLevelsRaw.shovel) ? Math.max(1, Math.floor(toolLevelsRaw.shovel)) : 1,
      wheelbarrow: typeof toolLevelsRaw.wheelbarrow === "number" && Number.isFinite(toolLevelsRaw.wheelbarrow) ? Math.max(1, Math.floor(toolLevelsRaw.wheelbarrow)) : 1,
      launcher: typeof toolLevelsRaw.launcher === "number" && Number.isFinite(toolLevelsRaw.launcher) ? Math.max(1, Math.floor(toolLevelsRaw.launcher)) : 1
    },
    gearLevels: {
      rainGear: typeof gearLevelsRaw.rainGear === "number" && Number.isFinite(gearLevelsRaw.rainGear) ? Math.max(0, Math.floor(gearLevelsRaw.rainGear)) : 0,
      valueBoost: typeof gearLevelsRaw.valueBoost === "number" && Number.isFinite(gearLevelsRaw.valueBoost) ? Math.max(0, Math.floor(gearLevelsRaw.valueBoost)) : 0
    },
    activeTool
  };
}
async function loadSave() {
  const storage = window.pillowfort?.storage;
  if (storage) {
    try {
      const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 1200));
      const loaded = await Promise.race([storage.get(SAVE_KEY, null), timeout]);
      if (loaded !== null && loaded !== void 0) return hydrateSave(loaded);
    } catch {
    }
  }
  const raw = safeLocalGet(SAVE_KEY);
  if (!raw) return structuredClone(DEFAULT_SAVE);
  try {
    return hydrateSave(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}
function persistSave(data) {
  safeLocalSet(SAVE_KEY, JSON.stringify(data));
  const storage = window.pillowfort?.storage;
  if (storage) {
    void storage.set(SAVE_KEY, data).catch(() => {
    });
  }
}
function registerAutoSave(getSnapshot) {
  const storage = window.pillowfort?.storage;
  if (storage?.onAutoSave) {
    return storage.onAutoSave(
      () => ({ [SAVE_KEY]: getSnapshot() }),
      { intervalMs: 1e4 }
    );
  }
  const handler = () => persistSave(getSnapshot());
  window.addEventListener("pagehide", handler);
  return () => window.removeEventListener("pagehide", handler);
}
function setTouchControls(active, onLook) {
  if (!active) {
    window.pillowfort?.gamepad?.setControls(null);
    return;
  }
  window.pillowfort?.gamepad?.setControls({
    dpad: "wasd",
    a: { label: "DROP", key: "Space" },
    b: { label: "LEDGER", key: "KeyE" },
    y: { label: "TOOL", key: "KeyQ" },
    look: onLook
  });
}

// src/player.ts
import * as THREE2 from "three";

// src/world.ts
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
var PIT_RIM_RADIUS = 13.5;
var PIT_BOTTOM_Y = -28;
var PIT_TOP_FILL_Y = -0.9;
var PLAYER_MIN_RADIUS = 14.35;
var PLAYER_MAX_RADIUS = 26.5;
var QuarryWorld = class {
  scene;
  loader = new GLTFLoader();
  deskPosition = new THREE.Vector3(7.2, 0, 14.8);
  registerInteractMeshes = [];
  automationBays = [];
  sunLight;
  hemiLight;
  pitLight;
  clearSkyColor = new THREE.Color(9356776);
  rainSkyColor = new THREE.Color(3820124);
  clearFogColor = new THREE.Color(13162724);
  rainFogColor = new THREE.Color(3425108);
  groundMat;
  pitWallMat;
  fillMound;
  fillMoundMat;
  pitWall;
  currentPitBottomY = PIT_BOTTOM_Y;
  conveyorTemplate = null;
  registerLedMat = null;
  registerPulse = 0;
  // Falling item mesh pool
  itemPool = [];
  shapeGeos;
  shapeMats = /* @__PURE__ */ new Map();
  // Dust impact puffs
  dustPuffs = [];
  // Rain streaks
  rainLines;
  rainPositions;
  rainCount = 1200;
  rainVisualBlend = 0;
  constructor(scene2) {
    this.scene = scene2;
    this.scene.background = this.clearSkyColor.clone();
    this.scene.fog = new THREE.FogExp2(this.clearFogColor.getHex(), 0.0115);
    this.hemiLight = new THREE.HemisphereLight(14283007, 9136970, 1.55);
    this.scene.add(this.hemiLight);
    this.sunLight = new THREE.DirectionalLight(16773590, 2.8);
    this.sunLight.position.set(26, 42, 22);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 110;
    const d = 32;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -5e-4;
    this.scene.add(this.sunLight);
    this.pitLight = new THREE.PointLight(16765593, 140, 52, 1.6);
    this.pitLight.position.set(0, -6, 0);
    this.scene.add(this.pitLight);
    this.shapeGeos = {
      clod: new THREE.DodecahedronGeometry(0.55, 0),
      gravel: new THREE.IcosahedronGeometry(0.48, 0),
      rock: new THREE.DodecahedronGeometry(0.65, 0),
      girder: new THREE.BoxGeometry(1.35, 0.28, 0.34),
      slab: new THREE.BoxGeometry(1.05, 0.32, 0.85),
      ore: new THREE.OctahedronGeometry(0.68, 0)
    };
    this.buildTerrainAndPit();
    this.buildRimPropsAndMesas();
    this.initAutomationBays();
    this.initItemPool();
    this.initDustPool();
    this.initRainSystem();
    this.loadHeroModels();
  }
  loadTexture(path, repeatX, repeatY, isColor) {
    const tex = new THREE.TextureLoader().load(path);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return tex;
  }
  buildTerrainAndPit() {
    const groundColor = this.loadTexture("assets/textures/quarry_ground.png", 1, 1, true);
    const groundNorm = this.loadTexture("assets/textures/quarry_ground_normal.png", 1, 1, false);
    const groundRough = this.loadTexture("assets/textures/quarry_ground_roughness.png", 1, 1, false);
    this.groundMat = new THREE.MeshStandardMaterial({
      map: groundColor,
      normalMap: groundNorm,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: groundRough,
      roughness: 0.88,
      metalness: 0.05
    });
    const outerGeo = new THREE.RingGeometry(PIT_RIM_RADIUS, 88, 48, 6);
    outerGeo.rotateX(-Math.PI / 2);
    const pos = outerGeo.attributes.position;
    const uv = outerGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      uv.setXY(i, x * 0.12, z * 0.12);
      const r = Math.hypot(x, z);
      if (r > 29) {
        const hill = Math.sin(x * 0.07) * Math.cos(z * 0.07) * 2.2 + (r - 29) * 0.14;
        pos.setY(i, hill);
      }
    }
    outerGeo.computeVertexNormals();
    const outerMesh = new THREE.Mesh(outerGeo, this.groundMat);
    outerMesh.receiveShadow = true;
    this.scene.add(outerMesh);
    const rockColor = this.loadTexture("assets/textures/pit_rock.png", 8, 4, true);
    const rockNorm = this.loadTexture("assets/textures/pit_rock_normal.png", 8, 4, false);
    const rockRough = this.loadTexture("assets/textures/pit_rock_roughness.png", 8, 4, false);
    this.pitWallMat = new THREE.MeshStandardMaterial({
      map: rockColor,
      normalMap: rockNorm,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: rockRough,
      roughness: 0.9,
      metalness: 0.05,
      side: THREE.BackSide
    });
    const pitDepth = Math.abs(PIT_BOTTOM_Y) + 2;
    const wallGeo = new THREE.CylinderGeometry(PIT_RIM_RADIUS, PIT_RIM_RADIUS * 0.78, pitDepth, 32, 12, true);
    const wPos = wallGeo.attributes.position;
    for (let i = 0; i < wPos.count; i++) {
      const x = wPos.getX(i);
      const y = wPos.getY(i);
      const z = wPos.getZ(i);
      const ang = Math.atan2(z, x);
      const step = Math.sin(y * 0.65) * 0.42;
      const crag = Math.sin(ang * 7 + y * 0.3) * 0.35 + Math.cos(ang * 13) * 0.18;
      const r = Math.hypot(x, z);
      const scale = (r + step + crag) / Math.max(r, 1e-3);
      wPos.setX(i, x * scale);
      wPos.setZ(i, z * scale);
    }
    wallGeo.computeVertexNormals();
    this.pitWall = new THREE.Mesh(wallGeo, this.pitWallMat);
    this.pitWall.position.y = -pitDepth * 0.5 + 0.1;
    this.pitWall.receiveShadow = true;
    this.scene.add(this.pitWall);
    const metalTex = this.loadTexture("assets/textures/industrial_metal.png", 12, 1, true);
    const rimMat = new THREE.MeshStandardMaterial({
      map: metalTex,
      color: 14264130,
      roughness: 0.65,
      metalness: 0.35
    });
    const rimCollar = new THREE.Mesh(
      new THREE.TorusGeometry(PIT_RIM_RADIUS + 0.18, 0.32, 8, 40),
      rimMat
    );
    rimCollar.rotation.x = Math.PI / 2;
    rimCollar.position.y = 0.08;
    rimCollar.receiveShadow = true;
    rimCollar.castShadow = true;
    this.scene.add(rimCollar);
    const fillTex = this.loadTexture("assets/textures/pit_fill.png", 4, 4, true);
    this.fillMoundMat = new THREE.MeshStandardMaterial({
      map: fillTex,
      roughness: 0.92,
      metalness: 0.06
    });
    const moundGeo = new THREE.CylinderGeometry(PIT_RIM_RADIUS * 0.96, PIT_RIM_RADIUS * 0.96, 3, 28, 3);
    const mPos = moundGeo.attributes.position;
    for (let i = 0; i < mPos.count; i++) {
      const y = mPos.getY(i);
      if (y > 0) {
        const x = mPos.getX(i);
        const z = mPos.getZ(i);
        const r = Math.hypot(x, z);
        const dome = Math.max(0, 1 - (r / PIT_RIM_RADIUS) ** 2) * 1.65;
        const lumps = Math.sin(x * 0.9) * Math.cos(z * 0.9) * 0.42 + Math.sin(x * 2.1 + z * 1.7) * 0.18;
        mPos.setY(i, y + dome + lumps);
      }
    }
    moundGeo.computeVertexNormals();
    this.fillMound = new THREE.Mesh(moundGeo, this.fillMoundMat);
    this.fillMound.position.y = this.currentPitBottomY - 1.5;
    this.fillMound.receiveShadow = true;
    this.scene.add(this.fillMound);
  }
  buildRimPropsAndMesas() {
    const postMat = new THREE.MeshStandardMaterial({ color: 15771678, roughness: 0.55, metalness: 0.25 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 2765629, roughness: 0.5, metalness: 0.7 });
    const lampGlow = new THREE.MeshStandardMaterial({
      color: 16774614,
      emissive: 16770206,
      emissiveIntensity: 2.2,
      roughness: 0.2
    });
    const postGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.05, 8);
    for (let i = 0; i < 24; i++) {
      const ang = i / 24 * Math.PI * 2;
      const deg = (ang * 180 / Math.PI + 360) % 360;
      if (deg > 72 && deg < 112) continue;
      const r = PIT_RIM_RADIUS + 0.55;
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(Math.cos(ang) * r, 0.52, Math.sin(ang) * r);
      post.castShadow = true;
      post.receiveShadow = true;
      this.scene.add(post);
    }
    const poleGeo = new THREE.CylinderGeometry(0.14, 0.22, 9.5, 8);
    const headGeo = new THREE.BoxGeometry(1.4, 0.45, 0.55);
    const bulbGeo = new THREE.BoxGeometry(1.15, 0.26, 0.12);
    for (let i = 0; i < 4; i++) {
      const ang = Math.PI * 0.34 + i * (Math.PI / 2);
      const r = 24;
      const tower = new THREE.Group();
      tower.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
      tower.lookAt(0, 0, 0);
      const pole = new THREE.Mesh(poleGeo, darkSteel);
      pole.position.y = 4.75;
      pole.castShadow = true;
      tower.add(pole);
      const head = new THREE.Mesh(headGeo, darkSteel);
      head.position.set(0, 9.5, 0.35);
      head.rotation.x = 0.45;
      tower.add(head);
      const bulb = new THREE.Mesh(bulbGeo, lampGlow);
      bulb.position.set(0, 9.38, 0.62);
      bulb.rotation.x = 0.45;
      tower.add(bulb);
      this.scene.add(tower);
    }
    const supplyGroup = new THREE.Group();
    supplyGroup.position.set(-6.8, 0, 16.2);
    const dirtPile = new THREE.Mesh(
      new THREE.ConeGeometry(2.6, 1.85, 9),
      new THREE.MeshStandardMaterial({ color: 8081968, roughness: 0.94 })
    );
    dirtPile.position.y = 0.9;
    dirtPile.castShadow = true;
    dirtPile.receiveShadow = true;
    supplyGroup.add(dirtPile);
    const gravelPile = new THREE.Mesh(
      new THREE.ConeGeometry(2, 1.45, 8),
      new THREE.MeshStandardMaterial({ color: 9278620, roughness: 0.9 })
    );
    gravelPile.position.set(-2.3, 0.7, -1.2);
    gravelPile.castShadow = true;
    gravelPile.receiveShadow = true;
    supplyGroup.add(gravelPile);
    this.scene.add(supplyGroup);
    const boulderGeo = new THREE.DodecahedronGeometry(1, 0);
    const boulderMat = new THREE.MeshStandardMaterial({ color: 9400659, roughness: 0.92 });
    for (let i = 0; i < 22; i++) {
      const ang = i / 22 * Math.PI * 2 + 0.12;
      const dist = 36 + i % 4 * 7.5;
      const rock = new THREE.Mesh(boulderGeo, boulderMat);
      const sx = 3.5 + i % 3 * 2.4;
      const sy = 2.6 + i * 7 % 5 * 1.5;
      const sz = 3.2 + i * 3 % 4 * 2;
      rock.scale.set(sx, sy, sz);
      rock.position.set(Math.cos(ang) * dist, sy * 0.42, Math.sin(ang) * dist);
      rock.rotation.set(i * 0.4, i * 1.1, 0);
      rock.receiveShadow = true;
      this.scene.add(rock);
    }
  }
  initAutomationBays() {
    const bayAngles = [
      -Math.PI * 0.5,
      // North (directly across pit from spawn — very visible!)
      -Math.PI * 0.18,
      // North-East
      -Math.PI * 0.82,
      // North-West
      Math.PI * 0.08,
      // East
      Math.PI * 0.92,
      // West
      -Math.PI * 0.34
      // North-North-East
    ];
    const padGeo = new THREE.BoxGeometry(2.6, 0.14, 3.8);
    const padMat = new THREE.MeshStandardMaterial({ color: 3752781, roughness: 0.85, metalness: 0.25 });
    for (let i = 0; i < AUTOMATIONS.length; i++) {
      const ang = bayAngles[i];
      const padRadius = PIT_RIM_RADIUS + 2.1;
      const padPos = new THREE.Vector3(Math.cos(ang) * padRadius, 0, Math.sin(ang) * padRadius);
      const inwardDir = new THREE.Vector3(-Math.cos(ang), 0, -Math.sin(ang)).normalize();
      const chuteTip = new THREE.Vector3(
        Math.cos(ang) * (PIT_RIM_RADIUS - 0.65),
        1.75,
        Math.sin(ang) * (PIT_RIM_RADIUS - 0.65)
      );
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.set(padPos.x, 0.07, padPos.z);
      pad.lookAt(0, 0.07, 0);
      pad.receiveShadow = true;
      this.scene.add(pad);
      this.automationBays.push({
        index: i,
        angle: ang,
        padPos,
        chuteTip,
        inwardDir,
        machineGroup: null,
        slats: [],
        beaconMat: null,
        level: 0
      });
    }
  }
  loadHeroModels() {
    this.loader.load(
      "assets/models/cash_register_desk.glb",
      (gltf) => {
        const root = gltf.scene;
        root.position.copy(this.deskPosition);
        root.rotation.y = -0.52;
        root.scale.setScalar(1.18);
        root.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            this.registerInteractMeshes.push(child);
            const mat = child.material;
            if (mat && mat.name === "LEDScreen") {
              this.registerLedMat = mat;
            }
          }
        });
        this.scene.add(root);
      },
      void 0,
      () => {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 1.2, 1.2),
          new THREE.MeshStandardMaterial({ color: 7029795 })
        );
        box.position.set(this.deskPosition.x, 0.6, this.deskPosition.z);
        this.registerInteractMeshes.push(box);
        this.scene.add(box);
      }
    );
    this.loader.load("assets/models/conveyor_dropper.glb", (gltf) => {
      this.conveyorTemplate = gltf.scene;
      for (const bay of this.automationBays) {
        if (bay.level > 0 && !bay.machineGroup) {
          this.spawnConveyorVisual(bay);
        }
      }
    });
  }
  syncAutomationVisual(bayIndex, level) {
    const bay = this.automationBays[bayIndex];
    if (!bay) return;
    bay.level = level;
    if (level > 0 && !bay.machineGroup && this.conveyorTemplate) {
      this.spawnConveyorVisual(bay);
    }
    if (bay.machineGroup) {
      const s = 1 + (level - 1) * 0.06;
      bay.machineGroup.scale.set(s, s, s);
    }
  }
  spawnConveyorVisual(bay) {
    if (!this.conveyorTemplate) return;
    const clone = this.conveyorTemplate.clone(true);
    clone.position.copy(bay.padPos);
    clone.lookAt(0, 0, 0);
    const slats = [];
    let beaconMat = null;
    const accent = AUTOMATIONS[bay.index]?.accentColor ?? 16098851;
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.name.startsWith("Slat_")) {
          slats.push(child);
        }
        const origMat = child.material;
        if (origMat && origMat.name === "HopperOrange") {
          const tinted = origMat.clone();
          tinted.color.setHex(accent);
          child.material = tinted;
        }
        if (origMat && origMat.name === "BeaconAmber") {
          beaconMat = origMat.clone();
          child.material = beaconMat;
        }
      }
    });
    bay.machineGroup = clone;
    bay.slats = slats;
    bay.beaconMat = beaconMat;
    this.scene.add(clone);
  }
  initItemPool() {
    const poolSize = 110;
    const defaultMat = new THREE.MeshStandardMaterial({ color: 8081968, roughness: 0.85 });
    for (let i = 0; i < poolSize; i++) {
      const m = new THREE.Mesh(this.shapeGeos.clod, defaultMat);
      m.visible = false;
      m.castShadow = false;
      m.receiveShadow = true;
      this.scene.add(m);
      this.itemPool.push(m);
    }
  }
  getMaterialForDef(def) {
    let mat = this.shapeMats.get(def.id);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        color: def.color,
        roughness: def.shape === "girder" ? 0.45 : def.shape === "ore" ? 0.32 : 0.86,
        metalness: def.shape === "girder" ? 0.72 : def.shape === "ore" ? 0.35 : 0.06,
        emissive: def.shape === "ore" ? new THREE.Color(1272437) : new THREE.Color(0),
        emissiveIntensity: def.shape === "ore" ? 0.8 : 0
      });
      this.shapeMats.set(def.id, mat);
    }
    return mat;
  }
  acquireItemMesh(def) {
    for (let i = 0; i < this.itemPool.length; i++) {
      const m = this.itemPool[i];
      if (!m.visible) {
        m.geometry = this.shapeGeos[def.shape];
        m.material = this.getMaterialForDef(def);
        m.scale.setScalar(def.scale);
        m.visible = true;
        return i;
      }
    }
    return -1;
  }
  releaseItemMesh(idx) {
    if (idx >= 0 && idx < this.itemPool.length) {
      this.itemPool[idx].visible = false;
    }
  }
  syncFallingItems(items) {
    for (const it of items) {
      if (it.meshIndex < 0) continue;
      const m = this.itemPool[it.meshIndex];
      m.position.set(it.x, it.y, it.z);
      m.rotation.set(it.rx, it.ry, it.rz);
    }
  }
  initDustPool() {
    const geo = new THREE.DodecahedronGeometry(0.45, 0);
    for (let i = 0; i < 42; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 14271139,
        transparent: true,
        opacity: 0.75,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.dustPuffs.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.6, active: false });
    }
  }
  spawnImpactBurst(x, y, z, colorHex) {
    let spawned = 0;
    for (const puff of this.dustPuffs) {
      if (puff.active) continue;
      puff.active = true;
      puff.life = 0;
      puff.maxLife = 0.42 + Math.random() * 0.25;
      puff.mesh.visible = true;
      puff.mesh.position.set(x, y + 0.2, z);
      puff.mesh.scale.setScalar(0.55 + Math.random() * 0.4);
      const mat = puff.mesh.material;
      mat.color.setHex(colorHex).lerp(new THREE.Color(15128254), 0.5);
      mat.opacity = 0.8;
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.8;
      puff.vx = Math.cos(ang) * spd;
      puff.vy = 2 + Math.random() * 2.5;
      puff.vz = Math.sin(ang) * spd;
      spawned++;
      if (spawned >= 3) break;
    }
  }
  initRainSystem() {
    this.rainPositions = new Float32Array(this.rainCount * 6);
    for (let i = 0; i < this.rainCount; i++) {
      const x = (Math.random() - 0.5) * 62;
      const y = Math.random() * 34 - 8;
      const z = (Math.random() - 0.5) * 62;
      const idx = i * 6;
      this.rainPositions[idx] = x;
      this.rainPositions[idx + 1] = y;
      this.rainPositions[idx + 2] = z;
      this.rainPositions[idx + 3] = x - 0.14;
      this.rainPositions[idx + 4] = y - 1.15;
      this.rainPositions[idx + 5] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(this.rainPositions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 12180735,
      transparent: true,
      opacity: 0
    });
    this.rainLines = new THREE.LineSegments(geo, mat);
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);
  }
  pulseRegister() {
    this.registerPulse = 1;
  }
  setPitTier(tier) {
    const safeTier = Math.max(1, Math.min(40, Math.floor(tier)));
    const depthScale = 1 + (safeTier - 1) * 0.22;
    const wallHeight = Math.abs(PIT_BOTTOM_Y) + 2;
    this.currentPitBottomY = PIT_BOTTOM_Y * depthScale;
    this.pitWall.scale.y = depthScale;
    this.pitWall.position.y = -wallHeight * depthScale * 0.5 + 0.1;
    this.fillMound.position.y = this.currentPitBottomY - 1.5;
    this.pitLight.position.y = this.currentPitBottomY + Math.min(22, Math.abs(this.currentPitBottomY) * 0.78);
  }
  getFillSurfaceY(fillRatio) {
    const clamped = Math.max(0, Math.min(1, fillRatio));
    return this.currentPitBottomY + clamped * (PIT_TOP_FILL_Y - this.currentPitBottomY);
  }
  update(dt, elapsed2, fillRatio, isRaining) {
    const targetSurfaceY = this.getFillSurfaceY(fillRatio);
    const targetMoundY = targetSurfaceY - 1.4;
    this.fillMound.position.y += (targetMoundY - this.fillMound.position.y) * Math.min(1, dt * 6);
    if (this.registerPulse > 0) {
      this.registerPulse = Math.max(0, this.registerPulse - dt * 3.5);
      if (this.registerLedMat) {
        this.registerLedMat.emissiveIntensity = 2 + this.registerPulse * 4;
      }
    }
    const speedFactor = isRaining ? 0.68 : 1;
    for (const bay of this.automationBays) {
      if (!bay.machineGroup || bay.level <= 0) continue;
      if (bay.beaconMat) {
        bay.beaconMat.emissiveIntensity = 1.4 + Math.sin(elapsed2 * 5 + bay.index) * 0.9;
      }
      for (let i = 0; i < bay.slats.length; i++) {
        const slat = bay.slats[i];
        slat.position.z -= dt * (1.2 + bay.level * 0.25) * speedFactor;
        if (slat.position.z < -1.6) {
          slat.position.z += 3.2;
        }
        slat.position.y = 1.56 - slat.position.z * 0.08;
      }
    }
    for (const puff of this.dustPuffs) {
      if (!puff.active) continue;
      puff.life += dt;
      if (puff.life >= puff.maxLife) {
        puff.active = false;
        puff.mesh.visible = false;
        continue;
      }
      puff.mesh.position.x += puff.vx * dt;
      puff.mesh.position.y += puff.vy * dt;
      puff.mesh.position.z += puff.vz * dt;
      puff.vy -= 4.5 * dt;
      const t = puff.life / puff.maxLife;
      puff.mesh.scale.setScalar(0.6 + t * 1.35);
      puff.mesh.material.opacity = (1 - t) * 0.72;
    }
    const targetRain = isRaining ? 1 : 0;
    this.rainVisualBlend += (targetRain - this.rainVisualBlend) * Math.min(1, dt * 2.2);
    const bg = this.scene.background;
    bg.lerpColors(this.clearSkyColor, this.rainSkyColor, this.rainVisualBlend);
    const fog = this.scene.fog;
    fog.color.lerpColors(this.clearFogColor, this.rainFogColor, this.rainVisualBlend);
    fog.density = 0.0115 + this.rainVisualBlend * 0.011;
    this.sunLight.intensity = 2.8 - this.rainVisualBlend * 1.45;
    this.hemiLight.intensity = 1.55 - this.rainVisualBlend * 0.45;
    this.groundMat.roughness = 0.88 - this.rainVisualBlend * 0.56;
    this.pitWallMat.roughness = 0.9 - this.rainVisualBlend * 0.48;
    this.fillMoundMat.roughness = 0.92 - this.rainVisualBlend * 0.5;
    const rainMat = this.rainLines.material;
    rainMat.opacity = this.rainVisualBlend * 0.58;
    this.rainLines.visible = this.rainVisualBlend > 0.02;
    if (this.rainLines.visible) {
      const posArr = this.rainPositions;
      const fallStep = 28 * dt;
      const windStep = 3.2 * dt;
      for (let i = 0; i < this.rainCount; i++) {
        const idx = i * 6;
        posArr[idx] -= windStep;
        posArr[idx + 1] -= fallStep;
        posArr[idx + 3] -= windStep;
        posArr[idx + 4] -= fallStep;
        if (posArr[idx + 1] < -10) {
          const rx = (Math.random() - 0.5) * 62;
          const ry = 22 + Math.random() * 6;
          const rz = (Math.random() - 0.5) * 62;
          posArr[idx] = rx;
          posArr[idx + 1] = ry;
          posArr[idx + 2] = rz;
          posArr[idx + 3] = rx - 0.14;
          posArr[idx + 4] = ry - 1.15;
          posArr[idx + 5] = rz;
        }
      }
      this.rainLines.geometry.attributes.position.needsUpdate = true;
    }
  }
};

// src/player.ts
var PlayerController = class {
  camera;
  position = new THREE2.Vector3(0, 1.8, 17.8);
  yaw = 0;
  // Looking toward -Z (straight across the pit!)
  pitch = -0.26;
  // Slightly angled down into the massive pit
  isPointerLocked = false;
  activeTool = "shovel";
  keys = /* @__PURE__ */ new Set();
  viewmodelRoot = new THREE2.Group();
  viewmodels = {};
  swingTimer = 0;
  swingDuration = 0.28;
  bobPhase = 0;
  isDraggingLook = false;
  lastMouseX = 0;
  lastMouseY = 0;
  moveSpeed = 7.4;
  raycaster = new THREE2.Raycaster();
  centerNDC = new THREE2.Vector2(0, 0);
  constructor(camera2, canvas2, loader) {
    this.camera = camera2;
    this.camera.rotation.order = "YXZ";
    this.camera.add(this.viewmodelRoot);
    const vmLight = new THREE2.DirectionalLight(16774368, 0.9);
    vmLight.position.set(1.2, 1.6, 1.2);
    this.camera.add(vmLight);
    this.loadViewmodels(loader);
    this.bindInput(canvas2);
    this.applyCameraTransform();
  }
  loadViewmodels(loader) {
    const configs = [
      { id: "shovel", file: "assets/models/shovel_vm.glb", pos: [0.46, -0.44, -0.78], rot: [0.16, -0.24, 0.08], scale: 0.72 },
      { id: "wheelbarrow", file: "assets/models/wheelbarrow_vm.glb", pos: [0, -0.64, -1.05], rot: [0.14, 0, 0], scale: 0.68 },
      { id: "launcher", file: "assets/models/launcher_vm.glb", pos: [0.44, -0.38, -0.74], rot: [0.05, -0.1, 0], scale: 0.74 }
    ];
    for (const cfg of configs) {
      loader.load(cfg.file, (gltf) => {
        const g = gltf.scene;
        g.position.set(...cfg.pos);
        g.rotation.set(...cfg.rot);
        g.scale.setScalar(cfg.scale);
        g.visible = this.activeTool === cfg.id;
        g.traverse((c) => {
          if (c instanceof THREE2.Mesh) {
            c.castShadow = false;
            c.receiveShadow = false;
          }
        });
        this.viewmodelRoot.add(g);
        this.viewmodels[cfg.id] = g;
      });
    }
  }
  setTool(tool) {
    this.activeTool = tool;
    for (const [id, g] of Object.entries(this.viewmodels)) {
      if (g) g.visible = id === tool;
    }
  }
  triggerToolAnimation(duration = 0.28) {
    this.swingDuration = Math.max(0.16, duration);
    this.swingTimer = this.swingDuration;
  }
  lookBy(dx, dy) {
    const sens = 24e-4;
    this.yaw -= dx * sens;
    this.pitch = Math.max(-1.28, Math.min(1.15, this.pitch - dy * sens));
  }
  bindInput(canvas2) {
    window.addEventListener("keydown", (e) => {
      this.keys.add(e.code);
    });
    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener("blur", () => {
      this.keys.clear();
      this.isDraggingLook = false;
    });
    document.addEventListener("pointerlockchange", () => {
      this.isPointerLocked = document.pointerLockElement === canvas2;
    });
    document.addEventListener("mousemove", (e) => {
      if (this.isPointerLocked) {
        this.lookBy(e.movementX, e.movementY);
      } else if (this.isDraggingLook) {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.lookBy(dx * 1.4, dy * 1.4);
      }
    });
    canvas2.addEventListener("mousedown", (e) => {
      if (e.button === 2) {
        this.isDraggingLook = true;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
      }
    });
    window.addEventListener("mouseup", () => {
      this.isDraggingLook = false;
    });
    canvas2.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  requestPointerLock(canvas2) {
    if (document.pointerLockElement === canvas2) return;
    try {
      const p = canvas2.requestPointerLock?.();
      if (p && typeof p.catch === "function") p.catch(() => {
      });
    } catch {
    }
  }
  exitPointerLock() {
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
      }
    }
  }
  getForwardVector(target = new THREE2.Vector3()) {
    this.camera.getWorldDirection(target);
    return target;
  }
  isLookingAtRegister(registerMeshes, deskPos) {
    const dist = Math.hypot(this.position.x - deskPos.x, this.position.z - deskPos.z);
    if (dist > 6.2) return false;
    if (dist < 3.4) return true;
    if (registerMeshes.length === 0) return false;
    this.raycaster.setFromCamera(this.centerNDC, this.camera);
    this.raycaster.far = 6.5;
    const hits = this.raycaster.intersectObjects(registerMeshes, false);
    return hits.length > 0;
  }
  moveTo(x, z, lookAtX, lookAtY, lookAtZ) {
    this.position.set(x, 1.8, z);
    const dx = lookAtX - x;
    const dy = lookAtY - 1.8;
    const dz = lookAtZ - z;
    this.yaw = Math.atan2(-dx, -dz);
    const horiz = Math.hypot(dx, dz);
    this.pitch = Math.max(-1.25, Math.min(1.1, Math.atan2(dy, horiz)));
    this.applyCameraTransform();
  }
  update(dt, canControl, isRaining) {
    let moveForward = 0;
    let moveRight = 0;
    if (canControl) {
      if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) moveForward += 1;
      if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) moveForward -= 1;
      if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) moveRight += 1;
      if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) moveRight -= 1;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[0];
      if (pad) {
        if (Math.abs(pad.axes[0]) > 0.18) moveRight += pad.axes[0];
        if (Math.abs(pad.axes[1]) > 0.18) moveForward -= pad.axes[1];
        if (Math.abs(pad.axes[2]) > 0.18) this.yaw -= pad.axes[2] * dt * 2.4;
        if (Math.abs(pad.axes[3]) > 0.18) {
          this.pitch = Math.max(-1.25, Math.min(1.1, this.pitch - pad.axes[3] * dt * 1.9));
        }
      }
    }
    const len = Math.hypot(moveForward, moveRight);
    if (len > 0.01) {
      moveForward /= Math.max(1, len);
      moveRight /= Math.max(1, len);
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);
      const speed = this.moveSpeed * (isRaining ? 0.9 : 1);
      this.position.x += (fwdX * moveForward + rightX * moveRight) * speed * dt;
      this.position.z += (fwdZ * moveForward + rightZ * moveRight) * speed * dt;
      this.bobPhase += dt * 9.5;
    }
    const r = Math.hypot(this.position.x, this.position.z);
    if (r < PLAYER_MIN_RADIUS) {
      const scale = PLAYER_MIN_RADIUS / Math.max(r, 1e-3);
      this.position.x *= scale;
      this.position.z *= scale;
    } else if (r > PLAYER_MAX_RADIUS) {
      const scale = PLAYER_MAX_RADIUS / r;
      this.position.x *= scale;
      this.position.z *= scale;
    }
    const deskDx = this.position.x - 7.2;
    const deskDz = this.position.z - 14.8;
    const deskDist = Math.hypot(deskDx, deskDz);
    if (deskDist < 2.05) {
      const push = 2.05 / Math.max(deskDist, 1e-3);
      this.position.x = 7.2 + deskDx * push;
      this.position.z = 14.8 + deskDz * push;
    }
    let swingX = 0;
    let swingY = 0;
    let swingZ = 0;
    let swingPitch = 0;
    if (this.swingTimer > 0) {
      this.swingTimer = Math.max(0, this.swingTimer - dt);
      const p = 1 - this.swingTimer / this.swingDuration;
      const arch = Math.sin(p * Math.PI);
      if (this.activeTool === "shovel") {
        swingPitch = arch * 0.65;
        swingZ = -arch * 0.24;
        swingY = arch * 0.14;
      } else if (this.activeTool === "wheelbarrow") {
        swingPitch = -arch * 0.72;
        swingZ = -arch * 0.28;
        swingY = arch * 0.18;
      } else {
        const kick = Math.sin(Math.min(1, p * 2.2) * Math.PI) * (1 - p);
        swingZ = kick * 0.24;
        swingPitch = kick * 0.22;
      }
    }
    const bobY = Math.sin(this.bobPhase) * 0.022 * (len > 0.01 ? 1 : 0);
    const bobX = Math.cos(this.bobPhase * 0.5) * 0.018 * (len > 0.01 ? 1 : 0);
    this.viewmodelRoot.position.set(bobX + swingX, bobY + swingY, swingZ);
    this.viewmodelRoot.rotation.set(swingPitch, 0, 0);
    this.applyCameraTransform();
  }
  applyCameraTransform() {
    this.camera.position.copy(this.position);
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = 0;
  }
};

// src/simulation.ts
import * as THREE3 from "three";
var TycoonSimulation = class {
  save = structuredClone(DEFAULT_SAVE);
  weather = "clear";
  weatherTimer = 48;
  // First rainstorm arrives ~48s into shift
  toolCooldown = 0;
  pitCompletedPending = false;
  fallingItems = [];
  nextItemId = 1;
  autoAccumulators = /* @__PURE__ */ new Map();
  world;
  audio;
  callbacks;
  constructor(world2, audio2, callbacks) {
    this.world = world2;
    this.audio = audio2;
    this.callbacks = callbacks;
  }
  applyLoadedSave(loaded) {
    this.save = loaded;
    this.world.setPitTier(this.save.pitTier);
    for (const auto of AUTOMATIONS) {
      const lvl = this.save.automationLevels[auto.id] ?? 0;
      if (lvl > 0) {
        this.world.syncAutomationVisual(auto.bayIndex, lvl);
      }
    }
    this.callbacks.onStateChanged();
  }
  getRainSlowdownFactor() {
    if (this.weather !== "rain") return 1;
    const rainGear = this.save.gearLevels.rainGear ?? 0;
    const penalty = Math.max(0.07, 0.35 - rainGear * 0.07);
    return 1 - penalty;
  }
  getRainSlowdownPct() {
    return Math.round((1 - this.getRainSlowdownFactor()) * 100);
  }
  getValueMultiplier() {
    const boostLvl = this.save.gearLevels.valueBoost ?? 0;
    const tierMult = 1 + (this.save.pitTier - 1) * 0.45;
    return (1 + boostLvl * 0.25) * tierMult;
  }
  getUnlockedMaterialPool() {
    const list = MATERIALS.filter((m) => this.save.unlockedMaterials.includes(m.id));
    return list.length > 0 ? list : [MATERIALS[0]];
  }
  pickRandomMaterial(preferHeavy = false) {
    const pool = this.getUnlockedMaterialPool();
    if (pool.length === 1) return pool[0];
    const r = Math.random();
    if (preferHeavy && r < 0.72) {
      return pool[pool.length - 1];
    }
    if (r < 0.52) return pool[pool.length - 1];
    if (r < 0.82 && pool.length >= 2) return pool[pool.length - 2];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  getAutomationCost(id) {
    const def = AUTOMATIONS.find((a) => a.id === id);
    if (!def) return 999999;
    const lvl = this.save.automationLevels[id] ?? 0;
    return Math.round(def.baseCost * Math.pow(def.costScale, lvl));
  }
  getToolCost(id) {
    const def = TOOL_UPGRADES.find((t) => t.id === id);
    if (!def) return 999999;
    const lvl = this.save.toolLevels[id] ?? 1;
    return Math.round(def.baseCost * Math.pow(def.costScale, lvl - 1));
  }
  getGearCost(id) {
    const def = GEAR_UPGRADES.find((g) => g.id === id);
    if (!def) return 999999;
    const lvl = this.save.gearLevels[id] ?? 0;
    return Math.round(def.baseCost * Math.pow(def.costScale, lvl));
  }
  getAutoCashPerSec() {
    const pool = this.getUnlockedMaterialPool();
    const avgBase = pool.length === 1 ? pool[0].cashValue : pool[pool.length - 1].cashValue * 0.65 + pool[Math.max(0, pool.length - 2)].cashValue * 0.35;
    const rainFactor = this.getRainSlowdownFactor();
    const valMult = this.getValueMultiplier();
    let total = 0;
    for (const def of AUTOMATIONS) {
      const lvl = this.save.automationLevels[def.id] ?? 0;
      if (lvl <= 0) continue;
      const rate = def.baseDropsPerSec * (1 + (lvl - 1) * 0.42) * rainFactor;
      total += rate * avgBase * def.valueMultiplier * valMult;
    }
    return total;
  }
  getFillPercent() {
    return Math.min(100, this.save.pitFill / Math.max(1, this.save.pitCapacity) * 100);
  }
  triggerManualDrop(origin, aimDir) {
    if (this.toolCooldown > 0 || this.pitCompletedPending) {
      return { fired: false, cooldown: this.toolCooldown };
    }
    const toolId = this.save.activeTool;
    const def = TOOL_UPGRADES.find((t) => t.id === toolId) ?? TOOL_UPGRADES[0];
    const lvl = this.save.toolLevels[toolId] ?? 1;
    const rainFactor = this.getRainSlowdownFactor();
    const speedUpgrade = 1 + (lvl - 1) * 0.14;
    const cooldown = def.baseCooldown / (speedUpgrade * rainFactor);
    this.toolCooldown = cooldown;
    const count = def.baseBatchCount + (lvl - 1) * (toolId === "wheelbarrow" ? 2 : 1);
    const launchSpeed = (def.baseSpeed + (lvl - 1) * 1.4) * (0.85 + 0.15 * rainFactor);
    const toPit = new THREE3.Vector3(-origin.x, -4, -origin.z).normalize();
    const dir = aimDir.clone().normalize();
    if (dir.dot(toPit) > 0.25) {
      dir.y = Math.max(dir.y, toolId === "launcher" ? 0.12 : 0.04);
      dir.normalize();
    }
    const spread = toolId === "wheelbarrow" ? 0.26 : toolId === "shovel" ? 0.16 : 0.05;
    const toolCashBonus = toolId === "launcher" ? 1.45 : toolId === "wheelbarrow" ? 1.15 : 1;
    for (let i = 0; i < count; i++) {
      const mat = this.pickRandomMaterial(toolId === "launcher");
      const sx = origin.x + dir.x * 1.15 + (Math.random() - 0.5) * 0.45;
      const sy = origin.y - 0.28 + (Math.random() - 0.5) * 0.2;
      const sz = origin.z + dir.z * 1.15 + (Math.random() - 0.5) * 0.45;
      const vx = (dir.x + (Math.random() - 0.5) * spread) * launchSpeed;
      const vy = (dir.y + 0.18 + Math.random() * 0.14) * launchSpeed;
      const vz = (dir.z + (Math.random() - 0.5) * spread) * launchSpeed;
      this.spawnFallingItem(sx, sy, sz, vx, vy, vz, mat, toolCashBonus, false);
    }
    this.audio.play(toolId, 0.1);
    return { fired: true, cooldown };
  }
  spawnFallingItem(x, y, z, vx, vy, vz, material, cashMultiplier, fromAuto) {
    if (this.fallingItems.length >= 100) return;
    const meshIndex = this.world.acquireItemMesh(material);
    this.fallingItems.push({
      id: this.nextItemId++,
      x,
      y,
      z,
      vx,
      vy,
      vz,
      rx: Math.random() * 6,
      ry: Math.random() * 6,
      rz: Math.random() * 6,
      vrx: (Math.random() - 0.5) * 7,
      vry: (Math.random() - 0.5) * 7,
      vrz: (Math.random() - 0.5) * 7,
      material,
      cashMultiplier,
      fromAuto,
      meshIndex
    });
  }
  creditItemImpact(item, playFx) {
    const val = Math.max(1, Math.round(item.material.cashValue * item.cashMultiplier * this.getValueMultiplier()));
    this.save.cash += val;
    this.save.totalEarned += val;
    this.save.itemsDropped += 1;
    this.save.pitFill = Math.min(this.save.pitCapacity, this.save.pitFill + item.material.fillAmount);
    if (playFx) {
      const sfxKey = item.material.soundType === "metal" ? "impact_metal" : item.material.soundType === "heavy" ? "impact_heavy" : "impact_rock";
      this.audio.play(sfxKey, 0.14, item.fromAuto ? 0.55 : 1);
      this.world.spawnImpactBurst(item.x, item.y, item.z, item.material.color);
      this.world.pulseRegister();
      this.callbacks.onCashPopup(val, item.fromAuto);
    }
    if (!this.pitCompletedPending && this.save.pitFill >= this.save.pitCapacity) {
      this.pitCompletedPending = true;
      const bonus = Math.round(180 * Math.pow(2.1, this.save.pitTier - 1));
      this.save.cash += bonus;
      this.save.totalEarned += bonus;
      this.audio.play("upgrade", 0.02);
      persistSave(this.save);
      this.callbacks.onPitCompleted(this.save.pitTier, bonus);
    }
  }
  advanceToNextPitTier() {
    this.save.pitTier += 1;
    this.save.pitFill = 0;
    this.save.pitCapacity = Math.round(260 * Math.pow(2.15, this.save.pitTier - 1));
    this.world.setPitTier(this.save.pitTier);
    this.pitCompletedPending = false;
    persistSave(this.save);
    this.callbacks.onStateChanged();
  }
  buyAutomation(id) {
    const def = AUTOMATIONS.find((a) => a.id === id);
    if (!def) return false;
    const lvl = this.save.automationLevels[id] ?? 0;
    if (lvl >= def.maxLevel) return false;
    const cost = this.getAutomationCost(id);
    if (this.save.cash < cost) return false;
    this.save.cash -= cost;
    this.save.automationLevels[id] = lvl + 1;
    this.world.syncAutomationVisual(def.bayIndex, lvl + 1);
    this.audio.play("upgrade", 0.05);
    persistSave(this.save);
    this.callbacks.onStateChanged();
    return true;
  }
  buyMaterial(id) {
    const def = MATERIALS.find((m) => m.id === id);
    if (!def) return false;
    if (this.save.unlockedMaterials.includes(id)) return false;
    if (this.save.cash < def.cost) return false;
    this.save.cash -= def.cost;
    this.save.unlockedMaterials.push(id);
    this.audio.play("upgrade", 0.05);
    persistSave(this.save);
    this.callbacks.onStateChanged();
    return true;
  }
  buyToolUpgrade(id) {
    const def = TOOL_UPGRADES.find((t) => t.id === id);
    if (!def) return false;
    const lvl = this.save.toolLevels[id] ?? 1;
    if (lvl >= def.maxLevel) return false;
    const cost = this.getToolCost(id);
    if (this.save.cash < cost) return false;
    this.save.cash -= cost;
    this.save.toolLevels[id] = lvl + 1;
    this.audio.play("upgrade", 0.05);
    persistSave(this.save);
    this.callbacks.onStateChanged();
    return true;
  }
  buyGearUpgrade(id) {
    const def = GEAR_UPGRADES.find((g) => g.id === id);
    if (!def) return false;
    const lvl = this.save.gearLevels[id] ?? 0;
    if (lvl >= def.maxLevel) return false;
    const cost = this.getGearCost(id);
    if (this.save.cash < cost) return false;
    this.save.cash -= cost;
    this.save.gearLevels[id] = lvl + 1;
    this.audio.play("upgrade", 0.05);
    persistSave(this.save);
    this.callbacks.onStateChanged();
    return true;
  }
  triggerRain(durationSec = 26) {
    this.weather = "rain";
    this.weatherTimer = durationSec;
    this.audio.setRainIntensity(1);
    this.callbacks.onStateChanged();
  }
  clearWeather() {
    this.weather = "clear";
    this.weatherTimer = 55;
    this.audio.setRainIntensity(0);
    this.callbacks.onStateChanged();
  }
  step(dt, isPlaying) {
    if (!isPlaying) return;
    if (this.toolCooldown > 0) {
      this.toolCooldown = Math.max(0, this.toolCooldown - dt);
    }
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      if (this.weather === "clear") {
        this.weather = "rain";
        this.weatherTimer = 22 + Math.random() * 12;
        this.audio.setRainIntensity(1);
      } else {
        this.weather = "clear";
        this.weatherTimer = 46 + Math.random() * 22;
        this.audio.setRainIntensity(0);
      }
      this.callbacks.onStateChanged();
    }
    const rainFactor = this.getRainSlowdownFactor();
    if (!this.pitCompletedPending) {
      for (const def of AUTOMATIONS) {
        const lvl = this.save.automationLevels[def.id] ?? 0;
        if (lvl <= 0) continue;
        const bay = this.world.automationBays[def.bayIndex];
        if (!bay) continue;
        const dropsPerSec = def.baseDropsPerSec * (1 + (lvl - 1) * 0.42) * rainFactor;
        let acc = (this.autoAccumulators.get(def.id) ?? 0) + dt * dropsPerSec;
        let spawned = 0;
        while (acc >= 1 && spawned < 8 && this.fallingItems.length < 100) {
          acc -= 1;
          const mat = this.pickRandomMaterial(def.bayIndex >= 3);
          const tip = bay.chuteTip;
          const dir = bay.inwardDir;
          const speed = 3.2 + Math.random() * 2.2;
          this.spawnFallingItem(
            tip.x + (Math.random() - 0.5) * 0.5,
            tip.y,
            tip.z + (Math.random() - 0.5) * 0.5,
            dir.x * speed + (Math.random() - 0.5) * 0.9,
            0.8 + Math.random() * 0.8,
            dir.z * speed + (Math.random() - 0.5) * 0.9,
            mat,
            def.valueMultiplier,
            true
          );
          spawned += 1;
        }
        this.autoAccumulators.set(def.id, acc);
      }
    }
    const fillSurfaceY = this.world.getFillSurfaceY(this.save.pitFill / Math.max(1, this.save.pitCapacity));
    const gravity = 24;
    for (let i = this.fallingItems.length - 1; i >= 0; i--) {
      const it = this.fallingItems[i];
      it.vy -= gravity * dt;
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      it.z += it.vz * dt;
      it.rx += it.vrx * dt;
      it.ry += it.vry * dt;
      it.rz += it.vrz * dt;
      const r = Math.hypot(it.x, it.z);
      const insidePit = r < PIT_RIM_RADIUS - 0.4;
      if (insidePit) {
        const wallR = PIT_RIM_RADIUS * (0.94 + Math.max(0, it.y / 28 * 0.05));
        if (it.y < -0.5 && r > wallR - 0.6) {
          const nx = -it.x / Math.max(r, 1e-3);
          const nz = -it.z / Math.max(r, 1e-3);
          it.x = -nx * (wallR - 0.6);
          it.z = -nz * (wallR - 0.6);
          it.vx = nx * Math.abs(it.vx) * 0.5 + nx * 1.5;
          it.vz = nz * Math.abs(it.vz) * 0.5 + nz * 1.5;
        }
        if (it.y <= fillSurfaceY + 0.35) {
          this.world.releaseItemMesh(it.meshIndex);
          this.fallingItems.splice(i, 1);
          this.creditItemImpact(it, true);
          continue;
        }
      } else {
        if (it.y <= 0.3) {
          it.y = 0.3;
          it.vy = Math.abs(it.vy) * 0.25;
          if (r < PIT_RIM_RADIUS + 3.2) {
            const nx = -it.x / Math.max(r, 1e-3);
            const nz = -it.z / Math.max(r, 1e-3);
            it.vx = nx * 5.2;
            it.vz = nz * 5.2;
          } else {
            this.world.releaseItemMesh(it.meshIndex);
            this.fallingItems.splice(i, 1);
          }
        }
      }
    }
    this.world.syncFallingItems(this.fallingItems);
  }
};

// src/ui.ts
var GameUI = class {
  ledgerOpen = false;
  activeTab = "automation";
  titleScreen = document.getElementById("title-screen");
  hud = document.getElementById("hud");
  crosshair = document.getElementById("crosshair");
  contextPrompt = document.getElementById("context-prompt");
  cashPopups = document.getElementById("cash-popups");
  ledgerModal = document.getElementById("ledger-modal");
  ledgerBody = document.getElementById("ledger-body");
  ledgerCash = document.getElementById("ledger-cash");
  stageBanner = document.getElementById("stage-banner");
  stageBannerMsg = document.getElementById("stage-banner-msg");
  hudCash = document.getElementById("hud-cash");
  hudRate = document.getElementById("hud-rate");
  hudPitTier = document.getElementById("hud-pit-tier");
  hudFillPct = document.getElementById("hud-fill-pct");
  hudFillBar = document.getElementById("hud-fill-bar");
  hudWeather = document.getElementById("hud-weather");
  btnMute = document.getElementById("btn-mute");
  titleControlsHint = document.getElementById("title-controls-hint");
  toolSlots = Array.from(document.querySelectorAll(".tool-slot"));
  ledgerTabs = Array.from(document.querySelectorAll(".ledger-tab"));
  sim;
  hooks;
  constructor(sim2, hooks) {
    this.sim = sim2;
    this.hooks = hooks;
    this.bindEvents();
    this.updateDeviceCopy();
  }
  updateDeviceCopy() {
    const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
    if (isCoarse && this.titleControlsHint) {
      this.titleControlsHint.innerHTML = "<span><b>Stick</b> Move</span><span><b>Drag</b> Look</span><span><b>DROP</b> Dump</span><span><b>LEDGER</b> Shop</span>";
    }
  }
  bindEvents() {
    const btnStart = document.getElementById("btn-start");
    btnStart.addEventListener("click", () => this.hooks.onStart());
    const btnLedger = document.getElementById("btn-ledger");
    btnLedger.addEventListener("click", (e) => {
      e.stopPropagation();
      this.hooks.onToggleLedger();
    });
    const btnLedgerClose = document.getElementById("btn-ledger-close");
    btnLedgerClose.addEventListener("click", () => this.hooks.onToggleLedger(false));
    this.contextPrompt.addEventListener("click", (e) => {
      e.stopPropagation();
      this.hooks.onToggleLedger(true);
    });
    this.btnMute.addEventListener("click", (e) => {
      e.stopPropagation();
      this.hooks.onToggleMute();
    });
    const btnNextPit = document.getElementById("btn-next-pit");
    btnNextPit.addEventListener("click", () => {
      this.stageBanner.classList.remove("open");
      this.hooks.onNextPitTier();
    });
    for (const slot of this.toolSlots) {
      slot.addEventListener("click", (e) => {
        e.stopPropagation();
        const t = slot.dataset.tool;
        if (t) this.hooks.onSelectTool(t);
      });
    }
    for (const tab of this.ledgerTabs) {
      tab.addEventListener("click", () => {
        const next = tab.dataset.tab;
        if (!next) return;
        this.activeTab = next;
        for (const el of this.ledgerTabs) {
          el.classList.toggle("active", el.dataset.tab === next);
        }
        this.renderLedger();
      });
    }
  }
  setPlaying(active) {
    this.titleScreen.classList.toggle("hidden", active);
    this.hud.classList.toggle("active", active);
    this.crosshair.classList.toggle("active", active && !this.ledgerOpen);
  }
  setLedgerOpen(open) {
    this.ledgerOpen = open;
    this.ledgerModal.classList.toggle("open", open);
    this.crosshair.classList.toggle("active", !open && this.hud.classList.contains("active"));
    if (open) {
      this.renderLedger();
    }
  }
  setRegisterPromptVisible(visible) {
    this.contextPrompt.classList.toggle("visible", visible && !this.ledgerOpen);
  }
  setMutedState(muted) {
    this.btnMute.textContent = muted ? "SFX OFF" : "SFX ON";
    this.btnMute.classList.toggle("muted", muted);
  }
  showStageComplete(tier, bonusCash) {
    this.stageBannerMsg.textContent = `Pit Tier ${tier} is 100% filled! Site Completion Bonus: +$${this.formatMoney(bonusCash)}. Ready to excavate a deeper, richer abyss?`;
    this.stageBanner.classList.add("open");
  }
  spawnCashPopup(amount, fromAuto) {
    if (this.cashPopups.childElementCount > 4) return;
    const el = document.createElement("div");
    el.className = "cash-popup";
    el.textContent = fromAuto ? `+$${this.formatMoney(amount)} AUTO` : `+$${this.formatMoney(amount)}`;
    if (fromAuto) {
      el.style.fontSize = "16px";
      el.style.color = "#ffd15c";
    }
    this.cashPopups.appendChild(el);
    window.setTimeout(() => el.remove(), 900);
  }
  formatMoney(n) {
    if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
    if (n >= 1e4) return `${(n / 1e3).toFixed(1)}K`;
    return Math.floor(n).toLocaleString("en-US");
  }
  updateHud() {
    const s = this.sim.save;
    const cashText = `$${this.formatMoney(s.cash)}`;
    this.hudCash.textContent = cashText;
    this.ledgerCash.textContent = cashText;
    const autoRate = this.sim.getAutoCashPerSec();
    this.hudRate.textContent = `Auto: $${autoRate >= 10 ? Math.round(autoRate) : autoRate.toFixed(1)}/s`;
    const pct = this.sim.getFillPercent();
    this.hudPitTier.textContent = `PIT TIER ${s.pitTier}`;
    this.hudFillPct.textContent = `${pct.toFixed(1)}%`;
    this.hudFillBar.style.width = `${pct}%`;
    const isRain = this.sim.weather === "rain";
    this.hudWeather.classList.toggle("storm", isRain);
    if (isRain) {
      const slow = this.sim.getRainSlowdownPct();
      this.hudWeather.innerHTML = `<span>HEAVY RAIN \xB7 SLICK</span><span>-${slow}% DROP SPEED</span>`;
    } else {
      this.hudWeather.innerHTML = `<span>CLEAR SKIES</span><span>DROP SPEED 100%</span>`;
    }
    for (const slot of this.toolSlots) {
      const id = slot.dataset.tool;
      slot.classList.toggle("selected", id === s.activeTool);
      const tierEl = document.getElementById(`tool-tier-${id}`);
      if (tierEl) tierEl.textContent = `Lv.${s.toolLevels[id] ?? 1}`;
    }
    if (this.ledgerOpen) {
      this.refreshLedgerAffordability();
    }
  }
  refreshLedgerAffordability() {
    const cash = this.sim.save.cash;
    const buttons = this.ledgerBody.querySelectorAll("button[data-cost]");
    for (const btn of buttons) {
      const cost = Number(btn.dataset.cost);
      if (Number.isFinite(cost)) {
        btn.disabled = cash < cost;
      }
    }
  }
  renderLedger() {
    this.ledgerBody.innerHTML = "";
    const s = this.sim.save;
    if (this.activeTab === "automation") {
      for (const def of AUTOMATIONS) {
        const lvl = s.automationLevels[def.id] ?? 0;
        const maxed = lvl >= def.maxLevel;
        const cost = this.sim.getAutomationCost(def.id);
        const rate = (def.baseDropsPerSec * (1 + Math.max(0, lvl - 1) * 0.42)).toFixed(1);
        const card = this.createCard(
          def.name,
          lvl === 0 ? "UNBUILT" : `LV.${lvl}/${def.maxLevel}`,
          def.description,
          lvl === 0 ? `Installs Bay #${def.bayIndex + 1} (${def.baseDropsPerSec.toFixed(1)} drops/s)` : `Active Bay #${def.bayIndex + 1} \xB7 ${rate} drops/s \xB7 ${def.valueMultiplier}x value`,
          maxed ? "MAX LEVEL" : lvl === 0 ? `BUILD \xB7 $${this.formatMoney(cost)}` : `UPGRADE \xB7 $${this.formatMoney(cost)}`,
          cost,
          maxed,
          () => this.hooks.onBuyAutomation(def.id)
        );
        this.ledgerBody.appendChild(card);
      }
    } else if (this.activeTab === "materials") {
      for (const def of MATERIALS) {
        const owned = s.unlockedMaterials.includes(def.id);
        const card = this.createCard(
          def.name,
          owned ? "UNLOCKED" : "DELIVERY",
          def.description,
          `Base Payout: $${def.cashValue}/item \xB7 Pit Fill: +${def.fillAmount}`,
          owned ? "ACTIVE IN LOADS" : `UNLOCK \xB7 $${this.formatMoney(def.cost)}`,
          def.cost,
          owned,
          () => this.hooks.onBuyMaterial(def.id)
        );
        this.ledgerBody.appendChild(card);
      }
    } else {
      for (const def of TOOL_UPGRADES) {
        const lvl = s.toolLevels[def.id] ?? 1;
        const maxed = lvl >= def.maxLevel;
        const cost = this.sim.getToolCost(def.id);
        const tierName = def.tierNames[Math.min(lvl - 1, def.tierNames.length - 1)];
        const card = this.createCard(
          `${def.name}`,
          `LV.${lvl}/${def.maxLevel}`,
          def.description,
          `Current: ${tierName}`,
          maxed ? "MAX TIER" : `UPGRADE \xB7 $${this.formatMoney(cost)}`,
          cost,
          maxed,
          () => this.hooks.onBuyToolUpgrade(def.id)
        );
        this.ledgerBody.appendChild(card);
      }
      for (const def of GEAR_UPGRADES) {
        const lvl = s.gearLevels[def.id] ?? 0;
        const maxed = lvl >= def.maxLevel;
        const cost = this.sim.getGearCost(def.id);
        const statText = def.id === "rainGear" ? `Rain Slowdown: -${this.sim.getRainSlowdownPct()}% in storms` : `Cash Multiplier: ${this.sim.getValueMultiplier().toFixed(2)}x`;
        const card = this.createCard(
          def.name,
          `LV.${lvl}/${def.maxLevel}`,
          def.description,
          statText,
          maxed ? "MAX LEVEL" : `BUY \xB7 $${this.formatMoney(cost)}`,
          cost,
          maxed,
          () => this.hooks.onBuyGearUpgrade(def.id)
        );
        this.ledgerBody.appendChild(card);
      }
    }
  }
  createCard(title, badge, desc, stat, btnText, cost, maxed, onClick) {
    const card = document.createElement("div");
    card.className = maxed ? "upgrade-card maxed" : "upgrade-card";
    card.innerHTML = `
      <div>
        <div class="upgrade-top">
          <div class="upgrade-name">${title}</div>
          <div class="upgrade-lvl">${badge}</div>
        </div>
        <div class="upgrade-desc">${desc}</div>
      </div>
      <div>
        <div class="upgrade-stat">${stat}</div>
      </div>
    `;
    const btn = document.createElement("button");
    btn.className = "upgrade-buy-btn";
    btn.textContent = btnText;
    if (maxed) {
      btn.disabled = true;
    } else {
      btn.dataset.cost = String(cost);
      btn.disabled = this.sim.save.cash < cost;
      btn.addEventListener("click", () => {
        onClick();
        this.renderLedger();
      });
    }
    card.appendChild(btn);
    return card;
  }
};

// src/main.ts
var canvas = document.getElementById("game-canvas");
var renderer = new THREE4.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputColorSpace = THREE4.SRGBColorSpace;
renderer.toneMapping = THREE4.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE4.PCFShadowMap;
var scene = new THREE4.Scene();
var camera = new THREE4.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 240);
scene.add(camera);
var audio = new AudioManager();
var world = new QuarryWorld(scene);
var player = new PlayerController(camera, canvas, world.loader);
var screenState = "title";
var paused = false;
var nearRegister = false;
var elapsed = 0;
var saveReady = false;
var startQueued = false;
var ui;
var sim = new TycoonSimulation(world, audio, {
  onCashPopup: (amount, fromAuto) => {
    ui?.spawnCashPopup(amount, fromAuto);
  },
  onPitCompleted: (tier, bonusCash) => {
    player.exitPointerLock();
    setTouchControls(false);
    ui?.showStageComplete(tier, bonusCash);
  },
  onStateChanged: () => {
    ui?.updateHud();
  }
});
function selectTool(tool) {
  sim.save.activeTool = tool;
  player.setTool(tool);
  audio.play("click", 0.05);
  ui.updateHud();
}
function cycleTool(delta) {
  const order = ["shovel", "wheelbarrow", "launcher"];
  const idx = order.indexOf(sim.save.activeTool);
  const next = order[(idx + delta + order.length) % order.length];
  selectTool(next);
}
function toggleLedger(force) {
  if (screenState !== "playing") return;
  const next = force !== void 0 ? force : !ui.ledgerOpen;
  ui.setLedgerOpen(next);
  if (next) {
    player.exitPointerLock();
    setTouchControls(false);
    audio.play("cash", 0.04);
  } else {
    setTouchControls(true, (dx, dy) => player.lookBy(dx, dy));
    audio.play("click", 0.04);
  }
  ui.updateHud();
}
function performDrop() {
  if (screenState !== "playing" || ui.ledgerOpen || paused) return false;
  const dir = player.getForwardVector(new THREE4.Vector3());
  const res = sim.triggerManualDrop(player.position, dir);
  if (res.fired) {
    player.triggerToolAnimation(Math.min(0.45, res.cooldown * 0.8));
    if (navigator.vibrate) navigator.vibrate(12);
    ui.updateHud();
  }
  return res.fired;
}
function startGame() {
  if (screenState === "playing") return;
  if (!saveReady) {
    startQueued = true;
    return;
  }
  audio.unlock();
  audio.play("click");
  screenState = "playing";
  ui.setPlaying(true);
  ui.updateHud();
  player.setTool(sim.save.activeTool);
  player.moveTo(0, 16.2, 0, -6.5, 0);
  player.requestPointerLock(canvas);
  setTouchControls(true, (dx, dy) => player.lookBy(dx, dy));
}
ui = new GameUI(sim, {
  onStart: startGame,
  onSelectTool: selectTool,
  onToggleLedger: toggleLedger,
  onToggleMute: () => {
    audio.unlock();
    const muted = audio.toggleMute();
    ui.setMutedState(muted);
  },
  onNextPitTier: () => {
    sim.advanceToNextPitTier();
    setTouchControls(true, (dx, dy) => player.lookBy(dx, dy));
    player.requestPointerLock(canvas);
  },
  onBuyAutomation: (id) => sim.buyAutomation(id),
  onBuyMaterial: (id) => sim.buyMaterial(id),
  onBuyToolUpgrade: (id) => sim.buyToolUpgrade(id),
  onBuyGearUpgrade: (id) => sim.buyGearUpgrade(id)
});
loadSave().then((loaded) => {
  sim.applyLoadedSave(loaded);
  player.setTool(sim.save.activeTool);
  ui.updateHud();
  saveReady = true;
  if (startQueued) startGame();
}).catch(() => {
  saveReady = true;
  if (startQueued) startGame();
});
registerAutoSave(() => sim.save);
window.addEventListener("keydown", (e) => {
  if (screenState === "title") {
    if (e.code === "Enter" || e.code === "Space") {
      e.preventDefault();
      startGame();
    }
    return;
  }
  if (e.code === "KeyE" || e.code === "Tab") {
    e.preventDefault();
    toggleLedger();
    return;
  }
  if (e.code === "Escape" && ui.ledgerOpen) {
    toggleLedger(false);
    return;
  }
  if (e.code === "KeyM") {
    audio.unlock();
    ui.setMutedState(audio.toggleMute());
    return;
  }
  if (ui.ledgerOpen) return;
  if (e.code === "Digit1") selectTool("shovel");
  else if (e.code === "Digit2") selectTool("wheelbarrow");
  else if (e.code === "Digit3") selectTool("launcher");
  else if (e.code === "KeyQ") cycleTool(1);
  else if (e.code === "Space") {
    e.preventDefault();
    performDrop();
  }
});
window.addEventListener("wheel", (e) => {
  if (screenState !== "playing" || ui.ledgerOpen) return;
  cycleTool(e.deltaY > 0 ? 1 : -1);
});
canvas.addEventListener("pointerdown", (e) => {
  if (screenState !== "playing" || ui.ledgerOpen) return;
  audio.unlock();
  if (e.button === 0) {
    if (!player.isPointerLocked && e.pointerType === "mouse") {
      player.requestPointerLock(canvas);
    }
    if (nearRegister && Math.hypot(player.position.x - world.deskPosition.x, player.position.z - world.deskPosition.z) < 4.2) {
      toggleLedger(true);
    } else {
      performDrop();
    }
  }
});
function handleResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
window.addEventListener("resize", handleResize);
handleResize();
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  paused = true;
});
canvas.addEventListener("webglcontextrestored", () => {
  paused = false;
});
var FIXED_DT = 1 / 60;
var hudSyncTimer = 0;
function getStateSnapshot() {
  return {
    screen: screenState,
    score: sim.save.totalEarned,
    cash: sim.save.cash,
    pitFill: Number(sim.save.pitFill.toFixed(1)),
    pitCapacity: sim.save.pitCapacity,
    fillPercent: Number(sim.getFillPercent().toFixed(2)),
    pitTier: sim.save.pitTier,
    itemsDropped: sim.save.itemsDropped,
    activeTool: sim.save.activeTool,
    weather: sim.weather,
    rainSlowdownPct: sim.getRainSlowdownPct(),
    ledgerOpen: ui.ledgerOpen,
    nearRegister,
    autoCashPerSec: Number(sim.getAutoCashPerSec().toFixed(2)),
    lives: 1,
    player: {
      x: Number(player.position.x.toFixed(2)),
      y: Number(player.position.y.toFixed(2)),
      z: Number(player.position.z.toFixed(2)),
      yaw: Number(player.yaw.toFixed(3)),
      pitch: Number(player.pitch.toFixed(3))
    }
  };
}
function stepGame(dt) {
  elapsed += dt;
  if (screenState === "title") {
    const ang = elapsed * 0.14 + Math.PI * 0.45;
    camera.position.set(Math.cos(ang) * 20.5, 8.2, Math.sin(ang) * 20.5);
    camera.lookAt(0, -4.5, 0);
    world.update(dt, elapsed, sim.save.pitFill / Math.max(1, sim.save.pitCapacity), false);
    return;
  }
  const canControl = screenState === "playing" && !ui.ledgerOpen && !sim.pitCompletedPending;
  player.update(dt, canControl, sim.weather === "rain");
  if (canControl && navigator.getGamepads) {
    const pad = navigator.getGamepads()[0];
    if (pad && pad.buttons[0]?.pressed) {
      performDrop();
    }
  }
  sim.step(dt, !paused);
  world.update(
    dt,
    elapsed,
    sim.save.pitFill / Math.max(1, sim.save.pitCapacity),
    sim.weather === "rain"
  );
  audio.update(dt);
  nearRegister = player.isLookingAtRegister(world.registerInteractMeshes, world.deskPosition);
  ui.setRegisterPromptVisible(nearRegister);
  hudSyncTimer += dt;
  if (hudSyncTimer >= 0.12) {
    hudSyncTimer = 0;
    ui.updateHud();
  }
}
var gameHandle = {
  get state() {
    return getStateSnapshot();
  },
  sim(seconds) {
    const steps = Math.max(1, Math.round(seconds / FIXED_DT));
    for (let i = 0; i < steps; i++) {
      stepGame(FIXED_DT);
    }
    ui.updateHud();
  },
  pause() {
    paused = true;
  },
  resume() {
    paused = false;
  },
  triggerRain(durationSec = 26) {
    sim.triggerRain(durationSec);
    ui.updateHud();
  },
  clearWeather() {
    sim.clearWeather();
    ui.updateHud();
  },
  addCash(amount) {
    sim.save.cash += amount;
    sim.save.totalEarned += amount;
    persistSave(sim.save);
    ui.updateHud();
  },
  openLedger(open) {
    toggleLedger(open);
  },
  dropNow() {
    return performDrop();
  },
  moveToRegister() {
    player.moveTo(4.2, 17.5, world.deskPosition.x, 1.25, world.deskPosition.z);
  },
  moveToPitEdge() {
    player.moveTo(0, 15.2, 0, -8.5, 0);
  }
};
window.game = gameHandle;
var timer = new THREE4.Timer();
function animate(time) {
  requestAnimationFrame(animate);
  timer.update(time);
  const dt = Math.min(timer.getDelta(), 0.05);
  if (!paused) {
    stepGame(dt);
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
/*! Bundled license information:

howler/dist/howler.js:
  (*!
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
  (*!
   *  Spatial Plugin - Adds support for stereo and 3D audio where Web Audio is supported.
   *  
   *  howler.js v2.2.4
   *  howlerjs.com
   *
   *  (c) 2013-2020, James Simpson of GoldFire Studios
   *  goldfirestudios.com
   *
   *  MIT License
   *)
*/
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ob3dsZXIvZGlzdC9ob3dsZXIuanMiLCAiLi4vc3JjL21haW4udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy90eXBlcy50cyIsICIuLi9zcmMvcGxhdGZvcm0udHMiLCAiLi4vc3JjL3BsYXllci50cyIsICIuLi9zcmMvd29ybGQudHMiLCAiLi4vc3JjL3NpbXVsYXRpb24udHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyIvKiFcbiAqICBob3dsZXIuanMgdjIuMi40XG4gKiAgaG93bGVyanMuY29tXG4gKlxuICogIChjKSAyMDEzLTIwMjAsIEphbWVzIFNpbXBzb24gb2YgR29sZEZpcmUgU3R1ZGlvc1xuICogIGdvbGRmaXJlc3R1ZGlvcy5jb21cbiAqXG4gKiAgTUlUIExpY2Vuc2VcbiAqL1xuXG4oZnVuY3Rpb24oKSB7XG5cbiAgJ3VzZSBzdHJpY3QnO1xuXG4gIC8qKiBHbG9iYWwgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIHRoZSBnbG9iYWwgY29udHJvbGxlci4gQWxsIGNvbnRhaW5lZCBtZXRob2RzIGFuZCBwcm9wZXJ0aWVzIGFwcGx5XG4gICAqIHRvIGFsbCBzb3VuZHMgdGhhdCBhcmUgY3VycmVudGx5IHBsYXlpbmcgb3Igd2lsbCBiZSBpbiB0aGUgZnV0dXJlLlxuICAgKi9cbiAgdmFyIEhvd2xlckdsb2JhbCA9IGZ1bmN0aW9uKCkge1xuICAgIHRoaXMuaW5pdCgpO1xuICB9O1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlID0ge1xuICAgIC8qKlxuICAgICAqIEluaXRpYWxpemUgdGhlIGdsb2JhbCBIb3dsZXIgb2JqZWN0LlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBpbml0OiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIENyZWF0ZSBhIGdsb2JhbCBJRCBjb3VudGVyLlxuICAgICAgc2VsZi5fY291bnRlciA9IDEwMDA7XG5cbiAgICAgIC8vIFBvb2wgb2YgdW5sb2NrZWQgSFRNTDUgQXVkaW8gb2JqZWN0cy5cbiAgICAgIHNlbGYuX2h0bWw1QXVkaW9Qb29sID0gW107XG4gICAgICBzZWxmLmh0bWw1UG9vbFNpemUgPSAxMDtcblxuICAgICAgLy8gSW50ZXJuYWwgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX2NvZGVjcyA9IHt9O1xuICAgICAgc2VsZi5faG93bHMgPSBbXTtcbiAgICAgIHNlbGYuX211dGVkID0gZmFsc2U7XG4gICAgICBzZWxmLl92b2x1bWUgPSAxO1xuICAgICAgc2VsZi5fY2FuUGxheUV2ZW50ID0gJ2NhbnBsYXl0aHJvdWdoJztcbiAgICAgIHNlbGYuX25hdmlnYXRvciA9ICh0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJiB3aW5kb3cubmF2aWdhdG9yKSA/IHdpbmRvdy5uYXZpZ2F0b3IgOiBudWxsO1xuXG4gICAgICAvLyBQdWJsaWMgcHJvcGVydGllcy5cbiAgICAgIHNlbGYubWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBzZWxmLm5vQXVkaW8gPSBmYWxzZTtcbiAgICAgIHNlbGYudXNpbmdXZWJBdWRpbyA9IHRydWU7XG4gICAgICBzZWxmLmF1dG9TdXNwZW5kID0gdHJ1ZTtcbiAgICAgIHNlbGYuY3R4ID0gbnVsbDtcblxuICAgICAgLy8gU2V0IHRvIGZhbHNlIHRvIGRpc2FibGUgdGhlIGF1dG8gYXVkaW8gdW5sb2NrZXIuXG4gICAgICBzZWxmLmF1dG9VbmxvY2sgPSB0cnVlO1xuXG4gICAgICAvLyBTZXR1cCB0aGUgdmFyaW91cyBzdGF0ZSB2YWx1ZXMgZm9yIGdsb2JhbCB0cmFja2luZy5cbiAgICAgIHNlbGYuX3NldHVwKCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBnbG9iYWwgdm9sdW1lIGZvciBhbGwgc291bmRzLlxuICAgICAqIEBwYXJhbSAge0Zsb2F0fSB2b2wgVm9sdW1lIGZyb20gMC4wIHRvIDEuMC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXIvRmxvYXR9ICAgICBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCB2b2x1bWUuXG4gICAgICovXG4gICAgdm9sdW1lOiBmdW5jdGlvbih2b2wpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG4gICAgICB2b2wgPSBwYXJzZUZsb2F0KHZvbCk7XG5cbiAgICAgIC8vIElmIHdlIGRvbid0IGhhdmUgYW4gQXVkaW9Db250ZXh0IGNyZWF0ZWQgeWV0LCBydW4gdGhlIHNldHVwLlxuICAgICAgaWYgKCFzZWxmLmN0eCkge1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICBpZiAodHlwZW9mIHZvbCAhPT0gJ3VuZGVmaW5lZCcgJiYgdm9sID49IDAgJiYgdm9sIDw9IDEpIHtcbiAgICAgICAgc2VsZi5fdm9sdW1lID0gdm9sO1xuXG4gICAgICAgIC8vIERvbid0IHVwZGF0ZSBhbnkgb2YgdGhlIG5vZGVzIGlmIHdlIGFyZSBtdXRlZC5cbiAgICAgICAgaWYgKHNlbGYuX211dGVkKSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBXaGVuIHVzaW5nIFdlYiBBdWRpbywgd2UganVzdCBuZWVkIHRvIGFkanVzdCB0aGUgbWFzdGVyIGdhaW4uXG4gICAgICAgIGlmIChzZWxmLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgICAgICBzZWxmLm1hc3RlckdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2wsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFuZCBjaGFuZ2Ugdm9sdW1lIGZvciBhbGwgSFRNTDUgYXVkaW8gbm9kZXMuXG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAvLyBHZXQgYWxsIG9mIHRoZSBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2hvd2xzW2ldLl9nZXRTb3VuZElkcygpO1xuXG4gICAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgY2hhbmdlIHRoZSB2b2x1bWVzLlxuICAgICAgICAgICAgZm9yICh2YXIgaj0wOyBqPGlkcy5sZW5ndGg7IGorKykge1xuICAgICAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9ob3dsc1tpXS5fc291bmRCeUlkKGlkc1tqXSk7XG5cbiAgICAgICAgICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUudm9sdW1lID0gc291bmQuX3ZvbHVtZSAqIHZvbDtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZi5fdm9sdW1lO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIYW5kbGUgbXV0aW5nIGFuZCB1bm11dGluZyBnbG9iYWxseS5cbiAgICAgKiBAcGFyYW0gIHtCb29sZWFufSBtdXRlZCBJcyBtdXRlZCBvciBub3QuXG4gICAgICovXG4gICAgbXV0ZTogZnVuY3Rpb24obXV0ZWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIElmIHdlIGRvbid0IGhhdmUgYW4gQXVkaW9Db250ZXh0IGNyZWF0ZWQgeWV0LCBydW4gdGhlIHNldHVwLlxuICAgICAgaWYgKCFzZWxmLmN0eCkge1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICBzZWxmLl9tdXRlZCA9IG11dGVkO1xuXG4gICAgICAvLyBXaXRoIFdlYiBBdWRpbywgd2UganVzdCBuZWVkIHRvIG11dGUgdGhlIG1hc3RlciBnYWluLlxuICAgICAgaWYgKHNlbGYudXNpbmdXZWJBdWRpbykge1xuICAgICAgICBzZWxmLm1hc3RlckdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZShtdXRlZCA/IDAgOiBzZWxmLl92b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgfVxuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYW5kIG11dGUgYWxsIEhUTUw1IEF1ZGlvIG5vZGVzLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgLy8gR2V0IGFsbCBvZiB0aGUgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgICAgICB2YXIgaWRzID0gc2VsZi5faG93bHNbaV0uX2dldFNvdW5kSWRzKCk7XG5cbiAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgbWFyayB0aGUgYXVkaW8gbm9kZSBhcyBtdXRlZC5cbiAgICAgICAgICBmb3IgKHZhciBqPTA7IGo8aWRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9ob3dsc1tpXS5fc291bmRCeUlkKGlkc1tqXSk7XG5cbiAgICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5tdXRlZCA9IChtdXRlZCkgPyB0cnVlIDogc291bmQuX211dGVkO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSGFuZGxlIHN0b3BwaW5nIGFsbCBzb3VuZHMgZ2xvYmFsbHkuXG4gICAgICovXG4gICAgc3RvcDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYWxsIEhvd2xzIGFuZCBzdG9wIHRoZW0uXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgc2VsZi5faG93bHNbaV0uc3RvcCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogVW5sb2FkIGFuZCBkZXN0cm95IGFsbCBjdXJyZW50bHkgbG9hZGVkIEhvd2wgb2JqZWN0cy5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgdW5sb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIGZvciAodmFyIGk9c2VsZi5faG93bHMubGVuZ3RoLTE7IGk+PTA7IGktLSkge1xuICAgICAgICBzZWxmLl9ob3dsc1tpXS51bmxvYWQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ3JlYXRlIGEgbmV3IEF1ZGlvQ29udGV4dCB0byBtYWtlIHN1cmUgaXQgaXMgZnVsbHkgcmVzZXQuXG4gICAgICBpZiAoc2VsZi51c2luZ1dlYkF1ZGlvICYmIHNlbGYuY3R4ICYmIHR5cGVvZiBzZWxmLmN0eC5jbG9zZSAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc2VsZi5jdHguY2xvc2UoKTtcbiAgICAgICAgc2VsZi5jdHggPSBudWxsO1xuICAgICAgICBzZXR1cEF1ZGlvQ29udGV4dCgpO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ2hlY2sgZm9yIGNvZGVjIHN1cHBvcnQgb2Ygc3BlY2lmaWMgZXh0ZW5zaW9uLlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gZXh0IEF1ZGlvIGZpbGUgZXh0ZW50aW9uLlxuICAgICAqIEByZXR1cm4ge0Jvb2xlYW59XG4gICAgICovXG4gICAgY29kZWNzOiBmdW5jdGlvbihleHQpIHtcbiAgICAgIHJldHVybiAodGhpcyB8fCBIb3dsZXIpLl9jb2RlY3NbZXh0LnJlcGxhY2UoL154LS8sICcnKV07XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFNldHVwIHZhcmlvdXMgc3RhdGUgdmFsdWVzIGZvciBnbG9iYWwgdHJhY2tpbmcuXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9zZXR1cDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBLZWVwcyB0cmFjayBvZiB0aGUgc3VzcGVuZC9yZXN1bWUgc3RhdGUgb2YgdGhlIEF1ZGlvQ29udGV4dC5cbiAgICAgIHNlbGYuc3RhdGUgPSBzZWxmLmN0eCA/IHNlbGYuY3R4LnN0YXRlIHx8ICdzdXNwZW5kZWQnIDogJ3N1c3BlbmRlZCc7XG5cbiAgICAgIC8vIEF1dG9tYXRpY2FsbHkgYmVnaW4gdGhlIDMwLXNlY29uZCBzdXNwZW5kIHByb2Nlc3NcbiAgICAgIHNlbGYuX2F1dG9TdXNwZW5kKCk7XG5cbiAgICAgIC8vIENoZWNrIGlmIGF1ZGlvIGlzIGF2YWlsYWJsZS5cbiAgICAgIGlmICghc2VsZi51c2luZ1dlYkF1ZGlvKSB7XG4gICAgICAgIC8vIE5vIGF1ZGlvIGlzIGF2YWlsYWJsZSBvbiB0aGlzIHN5c3RlbSBpZiBub0F1ZGlvIGlzIHNldCB0byB0cnVlLlxuICAgICAgICBpZiAodHlwZW9mIEF1ZGlvICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YXIgdGVzdCA9IG5ldyBBdWRpbygpO1xuXG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGUgY2FucGxheXRocm91Z2ggZXZlbnQgaXMgYXZhaWxhYmxlLlxuICAgICAgICAgICAgaWYgKHR5cGVvZiB0ZXN0Lm9uY2FucGxheXRocm91Z2ggPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2NhblBsYXlFdmVudCA9ICdjYW5wbGF5JztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9IGNhdGNoKGUpIHtcbiAgICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gVGVzdCB0byBtYWtlIHN1cmUgYXVkaW8gaXNuJ3QgZGlzYWJsZWQgaW4gSW50ZXJuZXQgRXhwbG9yZXIuXG4gICAgICB0cnkge1xuICAgICAgICB2YXIgdGVzdCA9IG5ldyBBdWRpbygpO1xuICAgICAgICBpZiAodGVzdC5tdXRlZCkge1xuICAgICAgICAgIHNlbGYubm9BdWRpbyA9IHRydWU7XG4gICAgICAgIH1cbiAgICAgIH0gY2F0Y2ggKGUpIHt9XG5cbiAgICAgIC8vIENoZWNrIGZvciBzdXBwb3J0ZWQgY29kZWNzLlxuICAgICAgaWYgKCFzZWxmLm5vQXVkaW8pIHtcbiAgICAgICAgc2VsZi5fc2V0dXBDb2RlY3MoKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENoZWNrIGZvciBicm93c2VyIHN1cHBvcnQgZm9yIHZhcmlvdXMgY29kZWNzIGFuZCBjYWNoZSB0aGUgcmVzdWx0cy5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX3NldHVwQ29kZWNzOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG4gICAgICB2YXIgYXVkaW9UZXN0ID0gbnVsbDtcblxuICAgICAgLy8gTXVzdCB3cmFwIGluIGEgdHJ5L2NhdGNoIGJlY2F1c2UgSUUxMSBpbiBzZXJ2ZXIgbW9kZSB0aHJvd3MgYW4gZXJyb3IuXG4gICAgICB0cnkge1xuICAgICAgICBhdWRpb1Rlc3QgPSAodHlwZW9mIEF1ZGlvICE9PSAndW5kZWZpbmVkJykgPyBuZXcgQXVkaW8oKSA6IG51bGw7XG4gICAgICB9IGNhdGNoIChlcnIpIHtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIGlmICghYXVkaW9UZXN0IHx8IHR5cGVvZiBhdWRpb1Rlc3QuY2FuUGxheVR5cGUgIT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIHZhciBtcGVnVGVzdCA9IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXBlZzsnKS5yZXBsYWNlKC9ebm8kLywgJycpO1xuXG4gICAgICAvLyBPcGVyYSB2ZXJzaW9uIDwzMyBoYXMgbWl4ZWQgTVAzIHN1cHBvcnQsIHNvIHdlIG5lZWQgdG8gY2hlY2sgZm9yIGFuZCBibG9jayBpdC5cbiAgICAgIHZhciB1YSA9IHNlbGYuX25hdmlnYXRvciA/IHNlbGYuX25hdmlnYXRvci51c2VyQWdlbnQgOiAnJztcbiAgICAgIHZhciBjaGVja09wZXJhID0gdWEubWF0Y2goL09QUlxcLyhcXGQrKS9nKTtcbiAgICAgIHZhciBpc09sZE9wZXJhID0gKGNoZWNrT3BlcmEgJiYgcGFyc2VJbnQoY2hlY2tPcGVyYVswXS5zcGxpdCgnLycpWzFdLCAxMCkgPCAzMyk7XG4gICAgICB2YXIgY2hlY2tTYWZhcmkgPSB1YS5pbmRleE9mKCdTYWZhcmknKSAhPT0gLTEgJiYgdWEuaW5kZXhPZignQ2hyb21lJykgPT09IC0xO1xuICAgICAgdmFyIHNhZmFyaVZlcnNpb24gPSB1YS5tYXRjaCgvVmVyc2lvblxcLyguKj8pIC8pO1xuICAgICAgdmFyIGlzT2xkU2FmYXJpID0gKGNoZWNrU2FmYXJpICYmIHNhZmFyaVZlcnNpb24gJiYgcGFyc2VJbnQoc2FmYXJpVmVyc2lvblsxXSwgMTApIDwgMTUpO1xuXG4gICAgICBzZWxmLl9jb2RlY3MgPSB7XG4gICAgICAgIG1wMzogISEoIWlzT2xkT3BlcmEgJiYgKG1wZWdUZXN0IHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbXAzOycpLnJlcGxhY2UoL15ubyQvLCAnJykpKSxcbiAgICAgICAgbXBlZzogISFtcGVnVGVzdCxcbiAgICAgICAgb3B1czogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL29nZzsgY29kZWNzPVwib3B1c1wiJykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgb2dnOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vb2dnOyBjb2RlY3M9XCJ2b3JiaXNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG9nYTogISFhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL29nZzsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICB3YXY6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2F2OyBjb2RlY3M9XCIxXCInKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3dhdicpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBhYWM6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgY2FmOiAhIWF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1jYWY7JykucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgbTRhOiAhIShhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL3gtbTRhOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vbTRhOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vYWFjOycpKS5yZXBsYWNlKC9ebm8kLywgJycpLFxuICAgICAgICBtNGI6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1tNGI7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tNGI7JykgfHwgYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9hYWM7JykpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIG1wNDogISEoYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby94LW1wNDsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL21wNDsnKSB8fCBhdWRpb1Rlc3QuY2FuUGxheVR5cGUoJ2F1ZGlvL2FhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKSxcbiAgICAgICAgd2ViYTogISEoIWlzT2xkU2FmYXJpICYmIGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2VibTsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpKSxcbiAgICAgICAgd2VibTogISEoIWlzT2xkU2FmYXJpICYmIGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vd2VibTsgY29kZWNzPVwidm9yYmlzXCInKS5yZXBsYWNlKC9ebm8kLywgJycpKSxcbiAgICAgICAgZG9sYnk6ICEhYXVkaW9UZXN0LmNhblBsYXlUeXBlKCdhdWRpby9tcDQ7IGNvZGVjcz1cImVjLTNcIicpLnJlcGxhY2UoL15ubyQvLCAnJyksXG4gICAgICAgIGZsYWM6ICEhKGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8veC1mbGFjOycpIHx8IGF1ZGlvVGVzdC5jYW5QbGF5VHlwZSgnYXVkaW8vZmxhYzsnKSkucmVwbGFjZSgvXm5vJC8sICcnKVxuICAgICAgfTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFNvbWUgYnJvd3NlcnMvZGV2aWNlcyB3aWxsIG9ubHkgYWxsb3cgYXVkaW8gdG8gYmUgcGxheWVkIGFmdGVyIGEgdXNlciBpbnRlcmFjdGlvbi5cbiAgICAgKiBBdHRlbXB0IHRvIGF1dG9tYXRpY2FsbHkgdW5sb2NrIGF1ZGlvIG9uIHRoZSBmaXJzdCB1c2VyIGludGVyYWN0aW9uLlxuICAgICAqIENvbmNlcHQgZnJvbTogaHR0cDovL3BhdWxiYWthdXMuY29tL3R1dG9yaWFscy9odG1sNS93ZWItYXVkaW8tb24taW9zL1xuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfdW5sb2NrQXVkaW86IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzIHx8IEhvd2xlcjtcblxuICAgICAgLy8gT25seSBydW4gdGhpcyBpZiBXZWIgQXVkaW8gaXMgc3VwcG9ydGVkIGFuZCBpdCBoYXNuJ3QgYWxyZWFkeSBiZWVuIHVubG9ja2VkLlxuICAgICAgaWYgKHNlbGYuX2F1ZGlvVW5sb2NrZWQgfHwgIXNlbGYuY3R4KSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgc2VsZi5fYXVkaW9VbmxvY2tlZCA9IGZhbHNlO1xuICAgICAgc2VsZi5hdXRvVW5sb2NrID0gZmFsc2U7XG5cbiAgICAgIC8vIFNvbWUgbW9iaWxlIGRldmljZXMvcGxhdGZvcm1zIGhhdmUgZGlzdG9ydGlvbiBpc3N1ZXMgd2hlbiBvcGVuaW5nL2Nsb3NpbmcgdGFicyBhbmQvb3Igd2ViIHZpZXdzLlxuICAgICAgLy8gQnVncyBpbiB0aGUgYnJvd3NlciAoZXNwZWNpYWxseSBNb2JpbGUgU2FmYXJpKSBjYW4gY2F1c2UgdGhlIHNhbXBsZVJhdGUgdG8gY2hhbmdlIGZyb20gNDQxMDAgdG8gNDgwMDAuXG4gICAgICAvLyBCeSBjYWxsaW5nIEhvd2xlci51bmxvYWQoKSwgd2UgY3JlYXRlIGEgbmV3IEF1ZGlvQ29udGV4dCB3aXRoIHRoZSBjb3JyZWN0IHNhbXBsZVJhdGUuXG4gICAgICBpZiAoIXNlbGYuX21vYmlsZVVubG9hZGVkICYmIHNlbGYuY3R4LnNhbXBsZVJhdGUgIT09IDQ0MTAwKSB7XG4gICAgICAgIHNlbGYuX21vYmlsZVVubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgc2VsZi51bmxvYWQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2NyYXRjaCBidWZmZXIgZm9yIGVuYWJsaW5nIGlPUyB0byBkaXNwb3NlIG9mIHdlYiBhdWRpbyBidWZmZXJzIGNvcnJlY3RseSwgYXMgcGVyOlxuICAgICAgLy8gaHR0cDovL3N0YWNrb3ZlcmZsb3cuY29tL3F1ZXN0aW9ucy8yNDExOTY4NFxuICAgICAgc2VsZi5fc2NyYXRjaEJ1ZmZlciA9IHNlbGYuY3R4LmNyZWF0ZUJ1ZmZlcigxLCAxLCAyMjA1MCk7XG5cbiAgICAgIC8vIENhbGwgdGhpcyBtZXRob2Qgb24gdG91Y2ggc3RhcnQgdG8gY3JlYXRlIGFuZCBwbGF5IGEgYnVmZmVyLFxuICAgICAgLy8gdGhlbiBjaGVjayBpZiB0aGUgYXVkaW8gYWN0dWFsbHkgcGxheWVkIHRvIGRldGVybWluZSBpZlxuICAgICAgLy8gYXVkaW8gaGFzIG5vdyBiZWVuIHVubG9ja2VkIG9uIGlPUywgQW5kcm9pZCwgZXRjLlxuICAgICAgdmFyIHVubG9jayA9IGZ1bmN0aW9uKGUpIHtcbiAgICAgICAgLy8gQ3JlYXRlIGEgcG9vbCBvZiB1bmxvY2tlZCBIVE1MNSBBdWRpbyBvYmplY3RzIHRoYXQgY2FuXG4gICAgICAgIC8vIGJlIHVzZWQgZm9yIHBsYXlpbmcgc291bmRzIHdpdGhvdXQgdXNlciBpbnRlcmFjdGlvbi4gSFRNTDVcbiAgICAgICAgLy8gQXVkaW8gb2JqZWN0cyBtdXN0IGJlIGluZGl2aWR1YWxseSB1bmxvY2tlZCwgYXMgb3Bwb3NlZFxuICAgICAgICAvLyB0byB0aGUgV2ViQXVkaW8gQVBJIHdoaWNoIG9ubHkgbmVlZHMgYSBzaW5nbGUgYWN0aXZhdGlvbi5cbiAgICAgICAgLy8gVGhpcyBtdXN0IG9jY3VyIGJlZm9yZSBXZWJBdWRpbyBzZXR1cCBvciB0aGUgc291cmNlLm9uZW5kZWRcbiAgICAgICAgLy8gZXZlbnQgd2lsbCBub3QgZmlyZS5cbiAgICAgICAgd2hpbGUgKHNlbGYuX2h0bWw1QXVkaW9Qb29sLmxlbmd0aCA8IHNlbGYuaHRtbDVQb29sU2l6ZSkge1xuICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICB2YXIgYXVkaW9Ob2RlID0gbmV3IEF1ZGlvKCk7XG5cbiAgICAgICAgICAgIC8vIE1hcmsgdGhpcyBBdWRpbyBvYmplY3QgYXMgdW5sb2NrZWQgdG8gZW5zdXJlIGl0IGNhbiBnZXQgcmV0dXJuZWRcbiAgICAgICAgICAgIC8vIHRvIHRoZSB1bmxvY2tlZCBwb29sIHdoZW4gcmVsZWFzZWQuXG4gICAgICAgICAgICBhdWRpb05vZGUuX3VubG9ja2VkID0gdHJ1ZTtcblxuICAgICAgICAgICAgLy8gQWRkIHRoZSBhdWRpbyBub2RlIHRvIHRoZSBwb29sLlxuICAgICAgICAgICAgc2VsZi5fcmVsZWFzZUh0bWw1QXVkaW8oYXVkaW9Ob2RlKTtcbiAgICAgICAgICB9IGNhdGNoIChlKSB7XG4gICAgICAgICAgICBzZWxmLm5vQXVkaW8gPSB0cnVlO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gTG9vcCB0aHJvdWdoIGFueSBhc3NpZ25lZCBhdWRpbyBub2RlcyBhbmQgdW5sb2NrIHRoZW0uXG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICghc2VsZi5faG93bHNbaV0uX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgICAvLyBHZXQgYWxsIG9mIHRoZSBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAgICAgICAgdmFyIGlkcyA9IHNlbGYuX2hvd2xzW2ldLl9nZXRTb3VuZElkcygpO1xuXG4gICAgICAgICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgdW5sb2NrIHRoZSBhdWRpbyBub2Rlcy5cbiAgICAgICAgICAgIGZvciAodmFyIGo9MDsgajxpZHMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5faG93bHNbaV0uX3NvdW5kQnlJZChpZHNbal0pO1xuXG4gICAgICAgICAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5fbm9kZSAmJiAhc291bmQuX25vZGUuX3VubG9ja2VkKSB7XG4gICAgICAgICAgICAgICAgc291bmQuX25vZGUuX3VubG9ja2VkID0gdHJ1ZTtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5sb2FkKCk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICAvLyBGaXggQW5kcm9pZCBjYW4gbm90IHBsYXkgaW4gc3VzcGVuZCBzdGF0ZS5cbiAgICAgICAgc2VsZi5fYXV0b1Jlc3VtZSgpO1xuXG4gICAgICAgIC8vIENyZWF0ZSBhbiBlbXB0eSBidWZmZXIuXG4gICAgICAgIHZhciBzb3VyY2UgPSBzZWxmLmN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IHNlbGYuX3NjcmF0Y2hCdWZmZXI7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KHNlbGYuY3R4LmRlc3RpbmF0aW9uKTtcblxuICAgICAgICAvLyBQbGF5IHRoZSBlbXB0eSBidWZmZXIuXG4gICAgICAgIGlmICh0eXBlb2Ygc291cmNlLnN0YXJ0ID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgIHNvdXJjZS5ub3RlT24oMCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc291cmNlLnN0YXJ0KDApO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2FsbGluZyByZXN1bWUoKSBvbiBhIHN0YWNrIGluaXRpYXRlZCBieSB1c2VyIGdlc3R1cmUgaXMgd2hhdCBhY3R1YWxseSB1bmxvY2tzIHRoZSBhdWRpbyBvbiBBbmRyb2lkIENocm9tZSA+PSA1NS5cbiAgICAgICAgaWYgKHR5cGVvZiBzZWxmLmN0eC5yZXN1bWUgPT09ICdmdW5jdGlvbicpIHtcbiAgICAgICAgICBzZWxmLmN0eC5yZXN1bWUoKTtcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFNldHVwIGEgdGltZW91dCB0byBjaGVjayB0aGF0IHdlIGFyZSB1bmxvY2tlZCBvbiB0aGUgbmV4dCBldmVudCBsb29wLlxuICAgICAgICBzb3VyY2Uub25lbmRlZCA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAgIHNvdXJjZS5kaXNjb25uZWN0KDApO1xuXG4gICAgICAgICAgLy8gVXBkYXRlIHRoZSB1bmxvY2tlZCBzdGF0ZSBhbmQgcHJldmVudCB0aGlzIGNoZWNrIGZyb20gaGFwcGVuaW5nIGFnYWluLlxuICAgICAgICAgIHNlbGYuX2F1ZGlvVW5sb2NrZWQgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gUmVtb3ZlIHRoZSB0b3VjaCBzdGFydCBsaXN0ZW5lci5cbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCd0b3VjaHN0YXJ0JywgdW5sb2NrLCB0cnVlKTtcbiAgICAgICAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKCd0b3VjaGVuZCcsIHVubG9jaywgdHJ1ZSk7XG4gICAgICAgICAgZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcignY2xpY2snLCB1bmxvY2ssIHRydWUpO1xuICAgICAgICAgIGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2ssIHRydWUpO1xuXG4gICAgICAgICAgLy8gTGV0IGFsbCBzb3VuZHMga25vdyB0aGF0IGF1ZGlvIGhhcyBiZWVuIHVubG9ja2VkLlxuICAgICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9ob3dscy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgc2VsZi5faG93bHNbaV0uX2VtaXQoJ3VubG9jaycpO1xuICAgICAgICAgIH1cbiAgICAgICAgfTtcbiAgICAgIH07XG5cbiAgICAgIC8vIFNldHVwIGEgdG91Y2ggc3RhcnQgbGlzdGVuZXIgdG8gYXR0ZW1wdCBhbiB1bmxvY2sgaW4uXG4gICAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCd0b3VjaHN0YXJ0JywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ3RvdWNoZW5kJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgdW5sb2NrLCB0cnVlKTtcbiAgICAgIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB1bmxvY2ssIHRydWUpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0IGFuIHVubG9ja2VkIEhUTUw1IEF1ZGlvIG9iamVjdCBmcm9tIHRoZSBwb29sLiBJZiBub25lIGFyZSBsZWZ0LFxuICAgICAqIHJldHVybiBhIG5ldyBBdWRpbyBvYmplY3QgYW5kIHRocm93IGEgd2FybmluZy5cbiAgICAgKiBAcmV0dXJuIHtBdWRpb30gSFRNTDUgQXVkaW8gb2JqZWN0LlxuICAgICAqL1xuICAgIF9vYnRhaW5IdG1sNUF1ZGlvOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcyB8fCBIb3dsZXI7XG5cbiAgICAgIC8vIFJldHVybiB0aGUgbmV4dCBvYmplY3QgZnJvbSB0aGUgcG9vbCBpZiBvbmUgZXhpc3RzLlxuICAgICAgaWYgKHNlbGYuX2h0bWw1QXVkaW9Qb29sLmxlbmd0aCkge1xuICAgICAgICByZXR1cm4gc2VsZi5faHRtbDVBdWRpb1Bvb2wucG9wKCk7XG4gICAgICB9XG5cbiAgICAgIC8vLkNoZWNrIGlmIHRoZSBhdWRpbyBpcyBsb2NrZWQgYW5kIHRocm93IGEgd2FybmluZy5cbiAgICAgIHZhciB0ZXN0UGxheSA9IG5ldyBBdWRpbygpLnBsYXkoKTtcbiAgICAgIGlmICh0ZXN0UGxheSAmJiB0eXBlb2YgUHJvbWlzZSAhPT0gJ3VuZGVmaW5lZCcgJiYgKHRlc3RQbGF5IGluc3RhbmNlb2YgUHJvbWlzZSB8fCB0eXBlb2YgdGVzdFBsYXkudGhlbiA9PT0gJ2Z1bmN0aW9uJykpIHtcbiAgICAgICAgdGVzdFBsYXkuY2F0Y2goZnVuY3Rpb24oKSB7XG4gICAgICAgICAgY29uc29sZS53YXJuKCdIVE1MNSBBdWRpbyBwb29sIGV4aGF1c3RlZCwgcmV0dXJuaW5nIHBvdGVudGlhbGx5IGxvY2tlZCBhdWRpbyBvYmplY3QuJyk7XG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gbmV3IEF1ZGlvKCk7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybiBhbiBhY3RpdmF0ZWQgSFRNTDUgQXVkaW8gb2JqZWN0IHRvIHRoZSBwb29sLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBfcmVsZWFzZUh0bWw1QXVkaW86IGZ1bmN0aW9uKGF1ZGlvKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXMgfHwgSG93bGVyO1xuXG4gICAgICAvLyBEb24ndCBhZGQgYXVkaW8gdG8gdGhlIHBvb2wgaWYgd2UgZG9uJ3Qga25vdyBpZiBpdCBoYXMgYmVlbiB1bmxvY2tlZC5cbiAgICAgIGlmIChhdWRpby5fdW5sb2NrZWQpIHtcbiAgICAgICAgc2VsZi5faHRtbDVBdWRpb1Bvb2wucHVzaChhdWRpbyk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBBdXRvbWF0aWNhbGx5IHN1c3BlbmQgdGhlIFdlYiBBdWRpbyBBdWRpb0NvbnRleHQgYWZ0ZXIgbm8gc291bmQgaGFzIHBsYXllZCBmb3IgMzAgc2Vjb25kcy5cbiAgICAgKiBUaGlzIHNhdmVzIHByb2Nlc3NpbmcvZW5lcmd5IGFuZCBmaXhlcyB2YXJpb3VzIGJyb3dzZXItc3BlY2lmaWMgYnVncyB3aXRoIGF1ZGlvIGdldHRpbmcgc3R1Y2suXG4gICAgICogQHJldHVybiB7SG93bGVyfVxuICAgICAqL1xuICAgIF9hdXRvU3VzcGVuZDogZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIGlmICghc2VsZi5hdXRvU3VzcGVuZCB8fCAhc2VsZi5jdHggfHwgdHlwZW9mIHNlbGYuY3R4LnN1c3BlbmQgPT09ICd1bmRlZmluZWQnIHx8ICFIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIGlmIGFueSBzb3VuZHMgYXJlIHBsYXlpbmcuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5faG93bHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHNlbGYuX2hvd2xzW2ldLl93ZWJBdWRpbykge1xuICAgICAgICAgIGZvciAodmFyIGo9MDsgajxzZWxmLl9ob3dsc1tpXS5fc291bmRzLmxlbmd0aDsgaisrKSB7XG4gICAgICAgICAgICBpZiAoIXNlbGYuX2hvd2xzW2ldLl9zb3VuZHNbal0uX3BhdXNlZCkge1xuICAgICAgICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHNlbGYuX3N1c3BlbmRUaW1lcikge1xuICAgICAgICBjbGVhclRpbWVvdXQoc2VsZi5fc3VzcGVuZFRpbWVyKTtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gc291bmQgaGFzIHBsYXllZCBhZnRlciAzMCBzZWNvbmRzLCBzdXNwZW5kIHRoZSBjb250ZXh0LlxuICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gc2V0VGltZW91dChmdW5jdGlvbigpIHtcbiAgICAgICAgaWYgKCFzZWxmLmF1dG9TdXNwZW5kKSB7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG5cbiAgICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gbnVsbDtcbiAgICAgICAgc2VsZi5zdGF0ZSA9ICdzdXNwZW5kaW5nJztcblxuICAgICAgICAvLyBIYW5kbGUgdXBkYXRpbmcgdGhlIHN0YXRlIG9mIHRoZSBhdWRpbyBjb250ZXh0IGFmdGVyIHN1c3BlbmRpbmcuXG4gICAgICAgIHZhciBoYW5kbGVTdXNwZW5zaW9uID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5zdGF0ZSA9ICdzdXNwZW5kZWQnO1xuXG4gICAgICAgICAgaWYgKHNlbGYuX3Jlc3VtZUFmdGVyU3VzcGVuZCkge1xuICAgICAgICAgICAgZGVsZXRlIHNlbGYuX3Jlc3VtZUFmdGVyU3VzcGVuZDtcbiAgICAgICAgICAgIHNlbGYuX2F1dG9SZXN1bWUoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH07XG5cbiAgICAgICAgLy8gRWl0aGVyIHRoZSBzdGF0ZSBnZXRzIHN1c3BlbmRlZCBvciBpdCBpcyBpbnRlcnJ1cHRlZC5cbiAgICAgICAgLy8gRWl0aGVyIHdheSwgd2UgbmVlZCB0byB1cGRhdGUgdGhlIHN0YXRlIHRvIHN1c3BlbmRlZC5cbiAgICAgICAgc2VsZi5jdHguc3VzcGVuZCgpLnRoZW4oaGFuZGxlU3VzcGVuc2lvbiwgaGFuZGxlU3VzcGVuc2lvbik7XG4gICAgICB9LCAzMDAwMCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBBdXRvbWF0aWNhbGx5IHJlc3VtZSB0aGUgV2ViIEF1ZGlvIEF1ZGlvQ29udGV4dCB3aGVuIGEgbmV3IHNvdW5kIGlzIHBsYXllZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsZXJ9XG4gICAgICovXG4gICAgX2F1dG9SZXN1bWU6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoIXNlbGYuY3R4IHx8IHR5cGVvZiBzZWxmLmN0eC5yZXN1bWUgPT09ICd1bmRlZmluZWQnIHx8ICFIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChzZWxmLnN0YXRlID09PSAncnVubmluZycgJiYgc2VsZi5jdHguc3RhdGUgIT09ICdpbnRlcnJ1cHRlZCcgJiYgc2VsZi5fc3VzcGVuZFRpbWVyKSB7XG4gICAgICAgIGNsZWFyVGltZW91dChzZWxmLl9zdXNwZW5kVGltZXIpO1xuICAgICAgICBzZWxmLl9zdXNwZW5kVGltZXIgPSBudWxsO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCBzZWxmLnN0YXRlID09PSAncnVubmluZycgJiYgc2VsZi5jdHguc3RhdGUgPT09ICdpbnRlcnJ1cHRlZCcpIHtcbiAgICAgICAgc2VsZi5jdHgucmVzdW1lKCkudGhlbihmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnN0YXRlID0gJ3J1bm5pbmcnO1xuXG4gICAgICAgICAgLy8gRW1pdCB0byBhbGwgSG93bHMgdGhhdCB0aGUgYXVkaW8gaGFzIHJlc3VtZWQuXG4gICAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgICBzZWxmLl9ob3dsc1tpXS5fZW1pdCgncmVzdW1lJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICBpZiAoc2VsZi5fc3VzcGVuZFRpbWVyKSB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX3N1c3BlbmRUaW1lcik7XG4gICAgICAgICAgc2VsZi5fc3VzcGVuZFRpbWVyID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChzZWxmLnN0YXRlID09PSAnc3VzcGVuZGluZycpIHtcbiAgICAgICAgc2VsZi5fcmVzdW1lQWZ0ZXJTdXNwZW5kID0gdHJ1ZTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuICB9O1xuXG4gIC8vIFNldHVwIHRoZSBnbG9iYWwgYXVkaW8gY29udHJvbGxlci5cbiAgdmFyIEhvd2xlciA9IG5ldyBIb3dsZXJHbG9iYWwoKTtcblxuICAvKiogR3JvdXAgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIGFuIGF1ZGlvIGdyb3VwIGNvbnRyb2xsZXIuXG4gICAqIEBwYXJhbSB7T2JqZWN0fSBvIFBhc3NlZCBpbiBwcm9wZXJ0aWVzIGZvciB0aGlzIGdyb3VwLlxuICAgKi9cbiAgdmFyIEhvd2wgPSBmdW5jdGlvbihvKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gVGhyb3cgYW4gZXJyb3IgaWYgbm8gc291cmNlIGlzIHByb3ZpZGVkLlxuICAgIGlmICghby5zcmMgfHwgby5zcmMubGVuZ3RoID09PSAwKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdBbiBhcnJheSBvZiBzb3VyY2UgZmlsZXMgbXVzdCBiZSBwYXNzZWQgd2l0aCBhbnkgbmV3IEhvd2wuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgc2VsZi5pbml0KG8pO1xuICB9O1xuICBIb3dsLnByb3RvdHlwZSA9IHtcbiAgICAvKipcbiAgICAgKiBJbml0aWFsaXplIGEgbmV3IEhvd2wgZ3JvdXAgb2JqZWN0LlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gbyBQYXNzZWQgaW4gcHJvcGVydGllcyBmb3IgdGhpcyBncm91cC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIGluaXQ6IGZ1bmN0aW9uKG8pIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgd2UgZG9uJ3QgaGF2ZSBhbiBBdWRpb0NvbnRleHQgY3JlYXRlZCB5ZXQsIHJ1biB0aGUgc2V0dXAuXG4gICAgICBpZiAoIUhvd2xlci5jdHgpIHtcbiAgICAgICAgc2V0dXBBdWRpb0NvbnRleHQoKTtcbiAgICAgIH1cblxuICAgICAgLy8gU2V0dXAgdXNlci1kZWZpbmVkIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX2F1dG9wbGF5ID0gby5hdXRvcGxheSB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX2Zvcm1hdCA9ICh0eXBlb2Ygby5mb3JtYXQgIT09ICdzdHJpbmcnKSA/IG8uZm9ybWF0IDogW28uZm9ybWF0XTtcbiAgICAgIHNlbGYuX2h0bWw1ID0gby5odG1sNSB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX211dGVkID0gby5tdXRlIHx8IGZhbHNlO1xuICAgICAgc2VsZi5fbG9vcCA9IG8ubG9vcCB8fCBmYWxzZTtcbiAgICAgIHNlbGYuX3Bvb2wgPSBvLnBvb2wgfHwgNTtcbiAgICAgIHNlbGYuX3ByZWxvYWQgPSAodHlwZW9mIG8ucHJlbG9hZCA9PT0gJ2Jvb2xlYW4nIHx8IG8ucHJlbG9hZCA9PT0gJ21ldGFkYXRhJykgPyBvLnByZWxvYWQgOiB0cnVlO1xuICAgICAgc2VsZi5fcmF0ZSA9IG8ucmF0ZSB8fCAxO1xuICAgICAgc2VsZi5fc3ByaXRlID0gby5zcHJpdGUgfHwge307XG4gICAgICBzZWxmLl9zcmMgPSAodHlwZW9mIG8uc3JjICE9PSAnc3RyaW5nJykgPyBvLnNyYyA6IFtvLnNyY107XG4gICAgICBzZWxmLl92b2x1bWUgPSBvLnZvbHVtZSAhPT0gdW5kZWZpbmVkID8gby52b2x1bWUgOiAxO1xuICAgICAgc2VsZi5feGhyID0ge1xuICAgICAgICBtZXRob2Q6IG8ueGhyICYmIG8ueGhyLm1ldGhvZCA/IG8ueGhyLm1ldGhvZCA6ICdHRVQnLFxuICAgICAgICBoZWFkZXJzOiBvLnhociAmJiBvLnhoci5oZWFkZXJzID8gby54aHIuaGVhZGVycyA6IG51bGwsXG4gICAgICAgIHdpdGhDcmVkZW50aWFsczogby54aHIgJiYgby54aHIud2l0aENyZWRlbnRpYWxzID8gby54aHIud2l0aENyZWRlbnRpYWxzIDogZmFsc2UsXG4gICAgICB9O1xuXG4gICAgICAvLyBTZXR1cCBhbGwgb3RoZXIgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fZHVyYXRpb24gPSAwO1xuICAgICAgc2VsZi5fc3RhdGUgPSAndW5sb2FkZWQnO1xuICAgICAgc2VsZi5fc291bmRzID0gW107XG4gICAgICBzZWxmLl9lbmRUaW1lcnMgPSB7fTtcbiAgICAgIHNlbGYuX3F1ZXVlID0gW107XG4gICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuXG4gICAgICAvLyBTZXR1cCBldmVudCBsaXN0ZW5lcnMuXG4gICAgICBzZWxmLl9vbmVuZCA9IG8ub25lbmQgPyBbe2ZuOiBvLm9uZW5kfV0gOiBbXTtcbiAgICAgIHNlbGYuX29uZmFkZSA9IG8ub25mYWRlID8gW3tmbjogby5vbmZhZGV9XSA6IFtdO1xuICAgICAgc2VsZi5fb25sb2FkID0gby5vbmxvYWQgPyBbe2ZuOiBvLm9ubG9hZH1dIDogW107XG4gICAgICBzZWxmLl9vbmxvYWRlcnJvciA9IG8ub25sb2FkZXJyb3IgPyBbe2ZuOiBvLm9ubG9hZGVycm9yfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucGxheWVycm9yID0gby5vbnBsYXllcnJvciA/IFt7Zm46IG8ub25wbGF5ZXJyb3J9XSA6IFtdO1xuICAgICAgc2VsZi5fb25wYXVzZSA9IG8ub25wYXVzZSA/IFt7Zm46IG8ub25wYXVzZX1dIDogW107XG4gICAgICBzZWxmLl9vbnBsYXkgPSBvLm9ucGxheSA/IFt7Zm46IG8ub25wbGF5fV0gOiBbXTtcbiAgICAgIHNlbGYuX29uc3RvcCA9IG8ub25zdG9wID8gW3tmbjogby5vbnN0b3B9XSA6IFtdO1xuICAgICAgc2VsZi5fb25tdXRlID0gby5vbm11dGUgPyBbe2ZuOiBvLm9ubXV0ZX1dIDogW107XG4gICAgICBzZWxmLl9vbnZvbHVtZSA9IG8ub252b2x1bWUgPyBbe2ZuOiBvLm9udm9sdW1lfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucmF0ZSA9IG8ub25yYXRlID8gW3tmbjogby5vbnJhdGV9XSA6IFtdO1xuICAgICAgc2VsZi5fb25zZWVrID0gby5vbnNlZWsgPyBbe2ZuOiBvLm9uc2Vla31dIDogW107XG4gICAgICBzZWxmLl9vbnVubG9jayA9IG8ub251bmxvY2sgPyBbe2ZuOiBvLm9udW5sb2NrfV0gOiBbXTtcbiAgICAgIHNlbGYuX29ucmVzdW1lID0gW107XG5cbiAgICAgIC8vIFdlYiBBdWRpbyBvciBIVE1MNSBBdWRpbz9cbiAgICAgIHNlbGYuX3dlYkF1ZGlvID0gSG93bGVyLnVzaW5nV2ViQXVkaW8gJiYgIXNlbGYuX2h0bWw1O1xuXG4gICAgICAvLyBBdXRvbWF0aWNhbGx5IHRyeSB0byBlbmFibGUgYXVkaW8uXG4gICAgICBpZiAodHlwZW9mIEhvd2xlci5jdHggIT09ICd1bmRlZmluZWQnICYmIEhvd2xlci5jdHggJiYgSG93bGVyLmF1dG9VbmxvY2spIHtcbiAgICAgICAgSG93bGVyLl91bmxvY2tBdWRpbygpO1xuICAgICAgfVxuXG4gICAgICAvLyBLZWVwIHRyYWNrIG9mIHRoaXMgSG93bCBncm91cCBpbiB0aGUgZ2xvYmFsIGNvbnRyb2xsZXIuXG4gICAgICBIb3dsZXIuX2hvd2xzLnB1c2goc2VsZik7XG5cbiAgICAgIC8vIElmIHRoZXkgc2VsZWN0ZWQgYXV0b3BsYXksIGFkZCBhIHBsYXkgZXZlbnQgdG8gdGhlIGxvYWQgcXVldWUuXG4gICAgICBpZiAoc2VsZi5fYXV0b3BsYXkpIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdwbGF5JyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5wbGF5KCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgLy8gTG9hZCB0aGUgc291cmNlIGZpbGUgdW5sZXNzIG90aGVyd2lzZSBzcGVjaWZpZWQuXG4gICAgICBpZiAoc2VsZi5fcHJlbG9hZCAmJiBzZWxmLl9wcmVsb2FkICE9PSAnbm9uZScpIHtcbiAgICAgICAgc2VsZi5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBMb2FkIHRoZSBhdWRpbyBmaWxlLlxuICAgICAqIEByZXR1cm4ge0hvd2xlcn1cbiAgICAgKi9cbiAgICBsb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciB1cmwgPSBudWxsO1xuXG4gICAgICAvLyBJZiBubyBhdWRpbyBpcyBhdmFpbGFibGUsIHF1aXQgaW1tZWRpYXRlbHkuXG4gICAgICBpZiAoSG93bGVyLm5vQXVkaW8pIHtcbiAgICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ05vIGF1ZGlvIHN1cHBvcnQuJyk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gTWFrZSBzdXJlIG91ciBzb3VyY2UgaXMgaW4gYW4gYXJyYXkuXG4gICAgICBpZiAodHlwZW9mIHNlbGYuX3NyYyA9PT0gJ3N0cmluZycpIHtcbiAgICAgICAgc2VsZi5fc3JjID0gW3NlbGYuX3NyY107XG4gICAgICB9XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCB0aGUgc291cmNlcyBhbmQgcGljayB0aGUgZmlyc3Qgb25lIHRoYXQgaXMgY29tcGF0aWJsZS5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zcmMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgdmFyIGV4dCwgc3RyO1xuXG4gICAgICAgIGlmIChzZWxmLl9mb3JtYXQgJiYgc2VsZi5fZm9ybWF0W2ldKSB7XG4gICAgICAgICAgLy8gSWYgYW4gZXh0ZW5zaW9uIHdhcyBzcGVjaWZpZWQsIHVzZSB0aGF0IGluc3RlYWQuXG4gICAgICAgICAgZXh0ID0gc2VsZi5fZm9ybWF0W2ldO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgc291cmNlIGlzIGEgc3RyaW5nLlxuICAgICAgICAgIHN0ciA9IHNlbGYuX3NyY1tpXTtcbiAgICAgICAgICBpZiAodHlwZW9mIHN0ciAhPT0gJ3N0cmluZycpIHtcbiAgICAgICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdOb24tc3RyaW5nIGZvdW5kIGluIHNlbGVjdGVkIGF1ZGlvIHNvdXJjZXMgLSBpZ25vcmluZy4nKTtcbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIEV4dHJhY3QgdGhlIGZpbGUgZXh0ZW5zaW9uIGZyb20gdGhlIFVSTCBvciBiYXNlNjQgZGF0YSBVUkkuXG4gICAgICAgICAgZXh0ID0gL15kYXRhOmF1ZGlvXFwvKFteOyxdKyk7L2kuZXhlYyhzdHIpO1xuICAgICAgICAgIGlmICghZXh0KSB7XG4gICAgICAgICAgICBleHQgPSAvXFwuKFteLl0rKSQvLmV4ZWMoc3RyLnNwbGl0KCc/JywgMSlbMF0pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChleHQpIHtcbiAgICAgICAgICAgIGV4dCA9IGV4dFsxXS50b0xvd2VyQ2FzZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIC8vIExvZyBhIHdhcm5pbmcgaWYgbm8gZXh0ZW5zaW9uIHdhcyBmb3VuZC5cbiAgICAgICAgaWYgKCFleHQpIHtcbiAgICAgICAgICBjb25zb2xlLndhcm4oJ05vIGZpbGUgZXh0ZW5zaW9uIHdhcyBmb3VuZC4gQ29uc2lkZXIgdXNpbmcgdGhlIFwiZm9ybWF0XCIgcHJvcGVydHkgb3Igc3BlY2lmeSBhbiBleHRlbnNpb24uJyk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBDaGVjayBpZiB0aGlzIGV4dGVuc2lvbiBpcyBhdmFpbGFibGUuXG4gICAgICAgIGlmIChleHQgJiYgSG93bGVyLmNvZGVjcyhleHQpKSB7XG4gICAgICAgICAgdXJsID0gc2VsZi5fc3JjW2ldO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICghdXJsKSB7XG4gICAgICAgIHNlbGYuX2VtaXQoJ2xvYWRlcnJvcicsIG51bGwsICdObyBjb2RlYyBzdXBwb3J0IGZvciBzZWxlY3RlZCBhdWRpbyBzb3VyY2VzLicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHNlbGYuX3NyYyA9IHVybDtcbiAgICAgIHNlbGYuX3N0YXRlID0gJ2xvYWRpbmcnO1xuXG4gICAgICAvLyBJZiB0aGUgaG9zdGluZyBwYWdlIGlzIEhUVFBTIGFuZCB0aGUgc291cmNlIGlzbid0LFxuICAgICAgLy8gZHJvcCBkb3duIHRvIEhUTUw1IEF1ZGlvIHRvIGF2b2lkIE1peGVkIENvbnRlbnQgZXJyb3JzLlxuICAgICAgaWYgKHdpbmRvdy5sb2NhdGlvbi5wcm90b2NvbCA9PT0gJ2h0dHBzOicgJiYgdXJsLnNsaWNlKDAsIDUpID09PSAnaHR0cDonKSB7XG4gICAgICAgIHNlbGYuX2h0bWw1ID0gdHJ1ZTtcbiAgICAgICAgc2VsZi5fd2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgIH1cblxuICAgICAgLy8gQ3JlYXRlIGEgbmV3IHNvdW5kIG9iamVjdCBhbmQgYWRkIGl0IHRvIHRoZSBwb29sLlxuICAgICAgbmV3IFNvdW5kKHNlbGYpO1xuXG4gICAgICAvLyBMb2FkIGFuZCBkZWNvZGUgdGhlIGF1ZGlvIGRhdGEgZm9yIHBsYXliYWNrLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgIGxvYWRCdWZmZXIoc2VsZik7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBQbGF5IGEgc291bmQgb3IgcmVzdW1lIHByZXZpb3VzIHBsYXliYWNrLlxuICAgICAqIEBwYXJhbSAge1N0cmluZy9OdW1iZXJ9IHNwcml0ZSAgIFNwcml0ZSBuYW1lIGZvciBzcHJpdGUgcGxheWJhY2sgb3Igc291bmQgaWQgdG8gY29udGludWUgcHJldmlvdXMuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gaW50ZXJuYWwgSW50ZXJuYWwgVXNlOiB0cnVlIHByZXZlbnRzIGV2ZW50IGZpcmluZy5cbiAgICAgKiBAcmV0dXJuIHtOdW1iZXJ9ICAgICAgICAgIFNvdW5kIElELlxuICAgICAqL1xuICAgIHBsYXk6IGZ1bmN0aW9uKHNwcml0ZSwgaW50ZXJuYWwpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBpZCA9IG51bGw7XG5cbiAgICAgIC8vIERldGVybWluZSBpZiBhIHNwcml0ZSwgc291bmQgaWQgb3Igbm90aGluZyB3YXMgcGFzc2VkXG4gICAgICBpZiAodHlwZW9mIHNwcml0ZSA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgaWQgPSBzcHJpdGU7XG4gICAgICAgIHNwcml0ZSA9IG51bGw7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiBzcHJpdGUgPT09ICdzdHJpbmcnICYmIHNlbGYuX3N0YXRlID09PSAnbG9hZGVkJyAmJiAhc2VsZi5fc3ByaXRlW3Nwcml0ZV0pIHtcbiAgICAgICAgLy8gSWYgdGhlIHBhc3NlZCBzcHJpdGUgZG9lc24ndCBleGlzdCwgZG8gbm90aGluZy5cbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiBzcHJpdGUgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIC8vIFVzZSB0aGUgZGVmYXVsdCBzb3VuZCBzcHJpdGUgKHBsYXlzIHRoZSBmdWxsIGF1ZGlvIGxlbmd0aCkuXG4gICAgICAgIHNwcml0ZSA9ICdfX2RlZmF1bHQnO1xuXG4gICAgICAgIC8vIENoZWNrIGlmIHRoZXJlIGlzIGEgc2luZ2xlIHBhdXNlZCBzb3VuZCB0aGF0IGlzbid0IGVuZGVkLlxuICAgICAgICAvLyBJZiB0aGVyZSBpcywgcGxheSB0aGF0IHNvdW5kLiBJZiBub3QsIGNvbnRpbnVlIGFzIHVzdWFsLlxuICAgICAgICBpZiAoIXNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgdmFyIG51bSA9IDA7XG4gICAgICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fcGF1c2VkICYmICFzZWxmLl9zb3VuZHNbaV0uX2VuZGVkKSB7XG4gICAgICAgICAgICAgIG51bSsrO1xuICAgICAgICAgICAgICBpZCA9IHNlbGYuX3NvdW5kc1tpXS5faWQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKG51bSA9PT0gMSkge1xuICAgICAgICAgICAgc3ByaXRlID0gbnVsbDtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgaWQgPSBudWxsO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBHZXQgdGhlIHNlbGVjdGVkIG5vZGUsIG9yIGdldCBvbmUgZnJvbSB0aGUgcG9vbC5cbiAgICAgIHZhciBzb3VuZCA9IGlkID8gc2VsZi5fc291bmRCeUlkKGlkKSA6IHNlbGYuX2luYWN0aXZlU291bmQoKTtcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGRvZXNuJ3QgZXhpc3QsIGRvIG5vdGhpbmcuXG4gICAgICBpZiAoIXNvdW5kKSB7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfVxuXG4gICAgICAvLyBTZWxlY3QgdGhlIHNwcml0ZSBkZWZpbml0aW9uLlxuICAgICAgaWYgKGlkICYmICFzcHJpdGUpIHtcbiAgICAgICAgc3ByaXRlID0gc291bmQuX3Nwcml0ZSB8fCAnX19kZWZhdWx0JztcbiAgICAgIH1cblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIHdlIG11c3Qgd2FpdCB0byBnZXQgdGhlIGF1ZGlvJ3MgZHVyYXRpb24uXG4gICAgICAvLyBXZSBhbHNvIG5lZWQgdG8gd2FpdCB0byBtYWtlIHN1cmUgd2UgZG9uJ3QgcnVuIGludG8gcmFjZSBjb25kaXRpb25zIHdpdGhcbiAgICAgIC8vIHRoZSBvcmRlciBvZiBmdW5jdGlvbiBjYWxscy5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcpIHtcbiAgICAgICAgLy8gU2V0IHRoZSBzcHJpdGUgdmFsdWUgb24gdGhpcyBzb3VuZC5cbiAgICAgICAgc291bmQuX3Nwcml0ZSA9IHNwcml0ZTtcblxuICAgICAgICAvLyBNYXJrIHRoaXMgc291bmQgYXMgbm90IGVuZGVkIGluIGNhc2UgYW5vdGhlciBzb3VuZCBpcyBwbGF5ZWQgYmVmb3JlIHRoaXMgb25lIGxvYWRzLlxuICAgICAgICBzb3VuZC5fZW5kZWQgPSBmYWxzZTtcblxuICAgICAgICAvLyBBZGQgdGhlIHNvdW5kIHRvIHRoZSBxdWV1ZSB0byBiZSBwbGF5ZWQgb24gbG9hZC5cbiAgICAgICAgdmFyIHNvdW5kSWQgPSBzb3VuZC5faWQ7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAncGxheScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYucGxheShzb3VuZElkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzb3VuZElkO1xuICAgICAgfVxuXG4gICAgICAvLyBEb24ndCBwbGF5IHRoZSBzb3VuZCBpZiBhbiBpZCB3YXMgcGFzc2VkIGFuZCBpdCBpcyBhbHJlYWR5IHBsYXlpbmcuXG4gICAgICBpZiAoaWQgJiYgIXNvdW5kLl9wYXVzZWQpIHtcbiAgICAgICAgLy8gVHJpZ2dlciB0aGUgcGxheSBldmVudCwgaW4gb3JkZXIgdG8ga2VlcCBpdGVyYXRpbmcgdGhyb3VnaCBxdWV1ZS5cbiAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgncGxheScpO1xuICAgICAgICB9XG5cbiAgICAgICAgcmV0dXJuIHNvdW5kLl9pZDtcbiAgICAgIH1cblxuICAgICAgLy8gTWFrZSBzdXJlIHRoZSBBdWRpb0NvbnRleHQgaXNuJ3Qgc3VzcGVuZGVkLCBhbmQgcmVzdW1lIGl0IGlmIGl0IGlzLlxuICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgIEhvd2xlci5fYXV0b1Jlc3VtZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBEZXRlcm1pbmUgaG93IGxvbmcgdG8gcGxheSBmb3IgYW5kIHdoZXJlIHRvIHN0YXJ0IHBsYXlpbmcuXG4gICAgICB2YXIgc2VlayA9IE1hdGgubWF4KDAsIHNvdW5kLl9zZWVrID4gMCA/IHNvdW5kLl9zZWVrIDogc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMF0gLyAxMDAwKTtcbiAgICAgIHZhciBkdXJhdGlvbiA9IE1hdGgubWF4KDAsICgoc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMF0gKyBzZWxmLl9zcHJpdGVbc3ByaXRlXVsxXSkgLyAxMDAwKSAtIHNlZWspO1xuICAgICAgdmFyIHRpbWVvdXQgPSAoZHVyYXRpb24gKiAxMDAwKSAvIE1hdGguYWJzKHNvdW5kLl9yYXRlKTtcbiAgICAgIHZhciBzdGFydCA9IHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdIC8gMTAwMDtcbiAgICAgIHZhciBzdG9wID0gKHNlbGYuX3Nwcml0ZVtzcHJpdGVdWzBdICsgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMV0pIC8gMTAwMDtcbiAgICAgIHNvdW5kLl9zcHJpdGUgPSBzcHJpdGU7XG5cbiAgICAgIC8vIE1hcmsgdGhlIHNvdW5kIGFzIGVuZGVkIGluc3RhbnRseSBzbyB0aGF0IHRoaXMgYXN5bmMgcGxheWJhY2tcbiAgICAgIC8vIGRvZXNuJ3QgZ2V0IGdyYWJiZWQgYnkgYW5vdGhlciBjYWxsIHRvIHBsYXkgd2hpbGUgdGhpcyBvbmUgd2FpdHMgdG8gc3RhcnQuXG4gICAgICBzb3VuZC5fZW5kZWQgPSBmYWxzZTtcblxuICAgICAgLy8gVXBkYXRlIHRoZSBwYXJhbWV0ZXJzIG9mIHRoZSBzb3VuZC5cbiAgICAgIHZhciBzZXRQYXJhbXMgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgc291bmQuX3BhdXNlZCA9IGZhbHNlO1xuICAgICAgICBzb3VuZC5fc2VlayA9IHNlZWs7XG4gICAgICAgIHNvdW5kLl9zdGFydCA9IHN0YXJ0O1xuICAgICAgICBzb3VuZC5fc3RvcCA9IHN0b3A7XG4gICAgICAgIHNvdW5kLl9sb29wID0gISEoc291bmQuX2xvb3AgfHwgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMl0pO1xuICAgICAgfTtcblxuICAgICAgLy8gRW5kIHRoZSBzb3VuZCBpbnN0YW50bHkgaWYgc2VlayBpcyBhdCB0aGUgZW5kLlxuICAgICAgaWYgKHNlZWsgPj0gc3RvcCkge1xuICAgICAgICBzZWxmLl9lbmRlZChzb3VuZCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQmVnaW4gdGhlIGFjdHVhbCBwbGF5YmFjay5cbiAgICAgIHZhciBub2RlID0gc291bmQuX25vZGU7XG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgLy8gRmlyZSB0aGlzIHdoZW4gdGhlIHNvdW5kIGlzIHJlYWR5IHRvIHBsYXkgdG8gYmVnaW4gV2ViIEF1ZGlvIHBsYXliYWNrLlxuICAgICAgICB2YXIgcGxheVdlYkF1ZGlvID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICBzZXRQYXJhbXMoKTtcbiAgICAgICAgICBzZWxmLl9yZWZyZXNoQnVmZmVyKHNvdW5kKTtcblxuICAgICAgICAgIC8vIFNldHVwIHRoZSBwbGF5YmFjayBwYXJhbXMuXG4gICAgICAgICAgdmFyIHZvbCA9IChzb3VuZC5fbXV0ZWQgfHwgc2VsZi5fbXV0ZWQpID8gMCA6IHNvdW5kLl92b2x1bWU7XG4gICAgICAgICAgbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKHZvbCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IEhvd2xlci5jdHguY3VycmVudFRpbWU7XG5cbiAgICAgICAgICAvLyBQbGF5IHRoZSBzb3VuZCB1c2luZyB0aGUgc3VwcG9ydGVkIG1ldGhvZC5cbiAgICAgICAgICBpZiAodHlwZW9mIG5vZGUuYnVmZmVyU291cmNlLnN0YXJ0ID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgc291bmQuX2xvb3AgPyBub2RlLmJ1ZmZlclNvdXJjZS5ub3RlR3JhaW5PbigwLCBzZWVrLCA4NjQwMCkgOiBub2RlLmJ1ZmZlclNvdXJjZS5ub3RlR3JhaW5PbigwLCBzZWVrLCBkdXJhdGlvbik7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNvdW5kLl9sb29wID8gbm9kZS5idWZmZXJTb3VyY2Uuc3RhcnQoMCwgc2VlaywgODY0MDApIDogbm9kZS5idWZmZXJTb3VyY2Uuc3RhcnQoMCwgc2VlaywgZHVyYXRpb24pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIFN0YXJ0IGEgbmV3IHRpbWVyIGlmIG5vbmUgaXMgcHJlc2VudC5cbiAgICAgICAgICBpZiAodGltZW91dCAhPT0gSW5maW5pdHkpIHtcbiAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gc2V0VGltZW91dChzZWxmLl9lbmRlZC5iaW5kKHNlbGYsIHNvdW5kKSwgdGltZW91dCk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgc2V0VGltZW91dChmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICAgICAgfSwgMCk7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIGlmIChIb3dsZXIuc3RhdGUgPT09ICdydW5uaW5nJyAmJiBIb3dsZXIuY3R4LnN0YXRlICE9PSAnaW50ZXJydXB0ZWQnKSB7XG4gICAgICAgICAgcGxheVdlYkF1ZGlvKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gV2FpdCBmb3IgdGhlIGF1ZGlvIGNvbnRleHQgdG8gcmVzdW1lIGJlZm9yZSBwbGF5aW5nLlxuICAgICAgICAgIHNlbGYub25jZSgncmVzdW1lJywgcGxheVdlYkF1ZGlvKTtcblxuICAgICAgICAgIC8vIENhbmNlbCB0aGUgZW5kIHRpbWVyLlxuICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmQuX2lkKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gRmlyZSB0aGlzIHdoZW4gdGhlIHNvdW5kIGlzIHJlYWR5IHRvIHBsYXkgdG8gYmVnaW4gSFRNTDUgQXVkaW8gcGxheWJhY2suXG4gICAgICAgIHZhciBwbGF5SHRtbDUgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgICBub2RlLmN1cnJlbnRUaW1lID0gc2VlaztcbiAgICAgICAgICBub2RlLm11dGVkID0gc291bmQuX211dGVkIHx8IHNlbGYuX211dGVkIHx8IEhvd2xlci5fbXV0ZWQgfHwgbm9kZS5tdXRlZDtcbiAgICAgICAgICBub2RlLnZvbHVtZSA9IHNvdW5kLl92b2x1bWUgKiBIb3dsZXIudm9sdW1lKCk7XG4gICAgICAgICAgbm9kZS5wbGF5YmFja1JhdGUgPSBzb3VuZC5fcmF0ZTtcblxuICAgICAgICAgIC8vIFNvbWUgYnJvd3NlcnMgd2lsbCB0aHJvdyBhbiBlcnJvciBpZiB0aGlzIGlzIGNhbGxlZCB3aXRob3V0IHVzZXIgaW50ZXJhY3Rpb24uXG4gICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgIHZhciBwbGF5ID0gbm9kZS5wbGF5KCk7XG5cbiAgICAgICAgICAgIC8vIFN1cHBvcnQgb2xkZXIgYnJvd3NlcnMgdGhhdCBkb24ndCBzdXBwb3J0IHByb21pc2VzLCBhbmQgdGh1cyBkb24ndCBoYXZlIHRoaXMgaXNzdWUuXG4gICAgICAgICAgICBpZiAocGxheSAmJiB0eXBlb2YgUHJvbWlzZSAhPT0gJ3VuZGVmaW5lZCcgJiYgKHBsYXkgaW5zdGFuY2VvZiBQcm9taXNlIHx8IHR5cGVvZiBwbGF5LnRoZW4gPT09ICdmdW5jdGlvbicpKSB7XG4gICAgICAgICAgICAgIC8vIEltcGxlbWVudHMgYSBsb2NrIHRvIHByZXZlbnQgRE9NRXhjZXB0aW9uOiBUaGUgcGxheSgpIHJlcXVlc3Qgd2FzIGludGVycnVwdGVkIGJ5IGEgY2FsbCB0byBwYXVzZSgpLlxuICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IHRydWU7XG5cbiAgICAgICAgICAgICAgLy8gU2V0IHBhcmFtIHZhbHVlcyBpbW1lZGlhdGVseS5cbiAgICAgICAgICAgICAgc2V0UGFyYW1zKCk7XG5cbiAgICAgICAgICAgICAgLy8gUmVsZWFzZXMgdGhlIGxvY2sgYW5kIGV4ZWN1dGVzIHF1ZXVlZCBhY3Rpb25zLlxuICAgICAgICAgICAgICBwbGF5XG4gICAgICAgICAgICAgICAgLnRoZW4oZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuICAgICAgICAgICAgICAgICAgbm9kZS5fdW5sb2NrZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5Jywgc291bmQuX2lkKTtcbiAgICAgICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0pXG4gICAgICAgICAgICAgICAgLmNhdGNoKGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSBmYWxzZTtcbiAgICAgICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXllcnJvcicsIHNvdW5kLl9pZCwgJ1BsYXliYWNrIHdhcyB1bmFibGUgdG8gc3RhcnQuIFRoaXMgaXMgbW9zdCBjb21tb25seSBhbiBpc3N1ZSAnICtcbiAgICAgICAgICAgICAgICAgICAgJ29uIG1vYmlsZSBkZXZpY2VzIGFuZCBDaHJvbWUgd2hlcmUgcGxheWJhY2sgd2FzIG5vdCB3aXRoaW4gYSB1c2VyIGludGVyYWN0aW9uLicpO1xuXG4gICAgICAgICAgICAgICAgICAvLyBSZXNldCB0aGUgZW5kZWQgYW5kIHBhdXNlZCB2YWx1ZXMuXG4gICAgICAgICAgICAgICAgICBzb3VuZC5fZW5kZWQgPSB0cnVlO1xuICAgICAgICAgICAgICAgICAgc291bmQuX3BhdXNlZCA9IHRydWU7XG4gICAgICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKCFpbnRlcm5hbCkge1xuICAgICAgICAgICAgICBzZWxmLl9wbGF5TG9jayA9IGZhbHNlO1xuICAgICAgICAgICAgICBzZXRQYXJhbXMoKTtcbiAgICAgICAgICAgICAgc2VsZi5fZW1pdCgncGxheScsIHNvdW5kLl9pZCk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIC8vIFNldHRpbmcgcmF0ZSBiZWZvcmUgcGxheWluZyB3b24ndCB3b3JrIGluIElFLCBzbyB3ZSBzZXQgaXQgYWdhaW4gaGVyZS5cbiAgICAgICAgICAgIG5vZGUucGxheWJhY2tSYXRlID0gc291bmQuX3JhdGU7XG5cbiAgICAgICAgICAgIC8vIElmIHRoZSBub2RlIGlzIHN0aWxsIHBhdXNlZCwgdGhlbiB3ZSBjYW4gYXNzdW1lIHRoZXJlIHdhcyBhIHBsYXliYWNrIGlzc3VlLlxuICAgICAgICAgICAgaWYgKG5vZGUucGF1c2VkKSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VtaXQoJ3BsYXllcnJvcicsIHNvdW5kLl9pZCwgJ1BsYXliYWNrIHdhcyB1bmFibGUgdG8gc3RhcnQuIFRoaXMgaXMgbW9zdCBjb21tb25seSBhbiBpc3N1ZSAnICtcbiAgICAgICAgICAgICAgICAnb24gbW9iaWxlIGRldmljZXMgYW5kIENocm9tZSB3aGVyZSBwbGF5YmFjayB3YXMgbm90IHdpdGhpbiBhIHVzZXIgaW50ZXJhY3Rpb24uJyk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gU2V0dXAgdGhlIGVuZCB0aW1lciBvbiBzcHJpdGVzIG9yIGxpc3RlbiBmb3IgdGhlIGVuZGVkIGV2ZW50LlxuICAgICAgICAgICAgaWYgKHNwcml0ZSAhPT0gJ19fZGVmYXVsdCcgfHwgc291bmQuX2xvb3ApIHtcbiAgICAgICAgICAgICAgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0gPSBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCB0aW1lb3V0KTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgICAgLy8gRmlyZSBlbmRlZCBvbiB0aGlzIGF1ZGlvIG5vZGUuXG4gICAgICAgICAgICAgICAgc2VsZi5fZW5kZWQoc291bmQpO1xuXG4gICAgICAgICAgICAgICAgLy8gQ2xlYXIgdGhpcyBsaXN0ZW5lci5cbiAgICAgICAgICAgICAgICBub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2VuZGVkJywgc2VsZi5fZW5kVGltZXJzW3NvdW5kLl9pZF0sIGZhbHNlKTtcbiAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZFRpbWVyc1tzb3VuZC5faWRdLCBmYWxzZSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdwbGF5ZXJyb3InLCBzb3VuZC5faWQsIGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9O1xuXG4gICAgICAgIC8vIElmIHRoaXMgaXMgc3RyZWFtaW5nIGF1ZGlvLCBtYWtlIHN1cmUgdGhlIHNyYyBpcyBzZXQgYW5kIGxvYWQgYWdhaW4uXG4gICAgICAgIGlmIChub2RlLnNyYyA9PT0gJ2RhdGE6YXVkaW8vd2F2O2Jhc2U2NCxVa2xHUmlnQUFBQlhRVlpGWm0xMElCSUFBQUFCQUFFQVJLd0FBSWhZQVFBQ0FCQUFBQUJrWVhSaEFnQUFBQUVBJykge1xuICAgICAgICAgIG5vZGUuc3JjID0gc2VsZi5fc3JjO1xuICAgICAgICAgIG5vZGUubG9hZCgpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUGxheSBpbW1lZGlhdGVseSBpZiByZWFkeSwgb3Igd2FpdCBmb3IgdGhlICdjYW5wbGF5dGhyb3VnaCdlIHZlbnQuXG4gICAgICAgIHZhciBsb2FkZWROb1JlYWR5U3RhdGUgPSAod2luZG93ICYmIHdpbmRvdy5lamVjdGEpIHx8ICghbm9kZS5yZWFkeVN0YXRlICYmIEhvd2xlci5fbmF2aWdhdG9yLmlzQ29jb29uSlMpO1xuICAgICAgICBpZiAobm9kZS5yZWFkeVN0YXRlID49IDMgfHwgbG9hZGVkTm9SZWFkeVN0YXRlKSB7XG4gICAgICAgICAgcGxheUh0bWw1KCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi5fcGxheUxvY2sgPSB0cnVlO1xuICAgICAgICAgIHNlbGYuX3N0YXRlID0gJ2xvYWRpbmcnO1xuXG4gICAgICAgICAgdmFyIGxpc3RlbmVyID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkZWQnO1xuICAgICAgICAgICAgXG4gICAgICAgICAgICAvLyBCZWdpbiBwbGF5YmFjay5cbiAgICAgICAgICAgIHBsYXlIdG1sNSgpO1xuXG4gICAgICAgICAgICAvLyBDbGVhciB0aGlzIGxpc3RlbmVyLlxuICAgICAgICAgICAgbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBsaXN0ZW5lciwgZmFsc2UpO1xuICAgICAgICAgIH07XG4gICAgICAgICAgbm9kZS5hZGRFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBsaXN0ZW5lciwgZmFsc2UpO1xuXG4gICAgICAgICAgLy8gQ2FuY2VsIHRoZSBlbmQgdGltZXIuXG4gICAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzb3VuZC5faWQ7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFBhdXNlIHBsYXliYWNrIGFuZCBzYXZlIGN1cnJlbnQgcG9zaXRpb24uXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgSUQgKGVtcHR5IHRvIHBhdXNlIGFsbCBpbiBncm91cCkuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBwYXVzZTogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQgb3IgYSBwbGF5KCkgcHJvbWlzZSBpcyBwZW5kaW5nLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gcGF1c2Ugd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJyB8fCBzZWxmLl9wbGF5TG9jaykge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3BhdXNlJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5wYXVzZShpZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gSWYgbm8gaWQgaXMgcGFzc2VkLCBnZXQgYWxsIElEJ3MgdG8gYmUgcGF1c2VkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBDbGVhciB0aGUgZW5kIHRpbWVyLlxuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kICYmICFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICAgICAgLy8gUmVzZXQgdGhlIHNlZWsgcG9zaXRpb24uXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzZWxmLnNlZWsoaWRzW2ldKTtcbiAgICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSAwO1xuICAgICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuXG4gICAgICAgICAgLy8gU3RvcCBjdXJyZW50bHkgcnVubmluZyBmYWRlcy5cbiAgICAgICAgICBzZWxmLl9zdG9wRmFkZShpZHNbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICAgICAgLy8gTWFrZSBzdXJlIHRoZSBzb3VuZCBoYXMgYmVlbiBjcmVhdGVkLlxuICAgICAgICAgICAgICBpZiAoIXNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZSkge1xuICAgICAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uubm90ZU9mZigwKTtcbiAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2Uuc3RvcCgwKTtcbiAgICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICAgICAgICBzZWxmLl9jbGVhbkJ1ZmZlcihzb3VuZC5fbm9kZSk7XG4gICAgICAgICAgICB9IGVsc2UgaWYgKCFpc05hTihzb3VuZC5fbm9kZS5kdXJhdGlvbikgfHwgc291bmQuX25vZGUuZHVyYXRpb24gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnBhdXNlKCk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgLy8gRmlyZSB0aGUgcGF1c2UgZXZlbnQsIHVubGVzcyBgdHJ1ZWAgaXMgcGFzc2VkIGFzIHRoZSAybmQgYXJndW1lbnQuXG4gICAgICAgIGlmICghYXJndW1lbnRzWzFdKSB7XG4gICAgICAgICAgc2VsZi5fZW1pdCgncGF1c2UnLCBzb3VuZCA/IHNvdW5kLl9pZCA6IG51bGwpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTdG9wIHBsYXliYWNrIGFuZCByZXNldCB0byBzdGFydC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBJRCAoZW1wdHkgdG8gc3RvcCBhbGwgaW4gZ3JvdXApLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IGludGVybmFsIEludGVybmFsIFVzZTogdHJ1ZSBwcmV2ZW50cyBldmVudCBmaXJpbmcuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBzdG9wOiBmdW5jdGlvbihpZCwgaW50ZXJuYWwpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBzdG9wIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdzdG9wJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5zdG9wKGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBzdG9wcGVkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBDbGVhciB0aGUgZW5kIHRpbWVyLlxuICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgLy8gUmVzZXQgdGhlIHNlZWsgcG9zaXRpb24uXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgICBzb3VuZC5fcmF0ZVNlZWsgPSAwO1xuICAgICAgICAgIHNvdW5kLl9wYXVzZWQgPSB0cnVlO1xuICAgICAgICAgIHNvdW5kLl9lbmRlZCA9IHRydWU7XG5cbiAgICAgICAgICAvLyBTdG9wIGN1cnJlbnRseSBydW5uaW5nIGZhZGVzLlxuICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkc1tpXSk7XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgICAvLyBNYWtlIHN1cmUgdGhlIHNvdW5kJ3MgQXVkaW9CdWZmZXJTb3VyY2VOb2RlIGhhcyBiZWVuIGNyZWF0ZWQuXG4gICAgICAgICAgICAgIGlmIChzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5zdG9wID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLm5vdGVPZmYoMCk7XG4gICAgICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5zdG9wKDApO1xuICAgICAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICAgICAgICAgIHNlbGYuX2NsZWFuQnVmZmVyKHNvdW5kLl9ub2RlKTtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfSBlbHNlIGlmICghaXNOYU4oc291bmQuX25vZGUuZHVyYXRpb24pIHx8IHNvdW5kLl9ub2RlLmR1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5jdXJyZW50VGltZSA9IHNvdW5kLl9zdGFydCB8fCAwO1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5wYXVzZSgpO1xuXG4gICAgICAgICAgICAgIC8vIElmIHRoaXMgaXMgYSBsaXZlIHN0cmVhbSwgc3RvcCBkb3dubG9hZCBvbmNlIHRoZSBhdWRpbyBpcyBzdG9wcGVkLlxuICAgICAgICAgICAgICBpZiAoc291bmQuX25vZGUuZHVyYXRpb24gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgICAgICAgc2VsZi5fY2xlYXJTb3VuZChzb3VuZC5fbm9kZSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoIWludGVybmFsKSB7XG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdzdG9wJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIE11dGUvdW5tdXRlIGEgc2luZ2xlIHNvdW5kIG9yIGFsbCBzb3VuZHMgaW4gdGhpcyBIb3dsIGdyb3VwLlxuICAgICAqIEBwYXJhbSAge0Jvb2xlYW59IG11dGVkIFNldCB0byB0cnVlIHRvIG11dGUgYW5kIGZhbHNlIHRvIHVubXV0ZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkICAgIFRoZSBzb3VuZCBJRCB0byB1cGRhdGUgKG9taXQgdG8gbXV0ZS91bm11dGUgYWxsKS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG11dGU6IGZ1bmN0aW9uKG11dGVkLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIG11dGUgd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJ3x8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgIHNlbGYuX3F1ZXVlLnB1c2goe1xuICAgICAgICAgIGV2ZW50OiAnbXV0ZScsXG4gICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgIHNlbGYubXV0ZShtdXRlZCwgaWQpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIGFwcGx5aW5nIG11dGUvdW5tdXRlIHRvIGFsbCBzb3VuZHMsIHVwZGF0ZSB0aGUgZ3JvdXAncyB2YWx1ZS5cbiAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIGlmICh0eXBlb2YgbXV0ZWQgPT09ICdib29sZWFuJykge1xuICAgICAgICAgIHNlbGYuX211dGVkID0gbXV0ZWQ7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGYuX211dGVkO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIElmIG5vIGlkIGlzIHBhc3NlZCwgZ2V0IGFsbCBJRCdzIHRvIGJlIG11dGVkLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcblxuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICAvLyBHZXQgdGhlIHNvdW5kLlxuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICBzb3VuZC5fbXV0ZWQgPSBtdXRlZDtcblxuICAgICAgICAgIC8vIENhbmNlbCBhY3RpdmUgZmFkZSBhbmQgc2V0IHRoZSB2b2x1bWUgdG8gdGhlIGVuZCB2YWx1ZS5cbiAgICAgICAgICBpZiAoc291bmQuX2ludGVydmFsKSB7XG4gICAgICAgICAgICBzZWxmLl9zdG9wRmFkZShzb3VuZC5faWQpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSkge1xuICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZShtdXRlZCA/IDAgOiBzb3VuZC5fdm9sdW1lLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5tdXRlZCA9IEhvd2xlci5fbXV0ZWQgPyB0cnVlIDogbXV0ZWQ7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgc2VsZi5fZW1pdCgnbXV0ZScsIHNvdW5kLl9pZCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIHZvbHVtZSBvZiB0aGlzIHNvdW5kIG9yIG9mIHRoZSBIb3dsIGdyb3VwLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICB2b2x1bWUoKSAtPiBSZXR1cm5zIHRoZSBncm91cCdzIHZvbHVtZSB2YWx1ZS5cbiAgICAgKiAgIHZvbHVtZShpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBjdXJyZW50IHZvbHVtZS5cbiAgICAgKiAgIHZvbHVtZSh2b2wpIC0+IFNldHMgdGhlIHZvbHVtZSBvZiBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIHZvbHVtZSh2b2wsIGlkKSAtPiBTZXRzIHRoZSB2b2x1bWUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSBSZXR1cm5zIHNlbGYgb3IgY3VycmVudCB2b2x1bWUuXG4gICAgICovXG4gICAgdm9sdW1lOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIHZvbCwgaWQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBSZXR1cm4gdGhlIHZhbHVlIG9mIHRoZSBncm91cHMnIHZvbHVtZS5cbiAgICAgICAgcmV0dXJuIHNlbGYuX3ZvbHVtZTtcbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEgfHwgYXJncy5sZW5ndGggPT09IDIgJiYgdHlwZW9mIGFyZ3NbMV0gPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIC8vIEZpcnN0IGNoZWNrIGlmIHRoaXMgaXMgYW4gSUQsIGFuZCBpZiBub3QsIGFzc3VtZSBpdCBpcyBhIG5ldyB2b2x1bWUuXG4gICAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcygpO1xuICAgICAgICB2YXIgaW5kZXggPSBpZHMuaW5kZXhPZihhcmdzWzBdKTtcbiAgICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMF0sIDEwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB2b2wgPSBwYXJzZUZsb2F0KGFyZ3NbMF0pO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID49IDIpIHtcbiAgICAgICAgdm9sID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgdm9sdW1lIG9yIHJldHVybiB0aGUgY3VycmVudCB2b2x1bWUuXG4gICAgICB2YXIgc291bmQ7XG4gICAgICBpZiAodHlwZW9mIHZvbCAhPT0gJ3VuZGVmaW5lZCcgJiYgdm9sID49IDAgJiYgdm9sIDw9IDEpIHtcbiAgICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2Ugdm9sdW1lIHdoZW4gY2FwYWJsZS5cbiAgICAgICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJ3x8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgICBldmVudDogJ3ZvbHVtZScsXG4gICAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgICBzZWxmLnZvbHVtZS5hcHBseShzZWxmLCBhcmdzKTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcblxuICAgICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91cCB2b2x1bWUuXG4gICAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgc2VsZi5fdm9sdW1lID0gdm9sO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gVXBkYXRlIG9uZSBvciBhbGwgdm9sdW1lcy5cbiAgICAgICAgaWQgPSBzZWxmLl9nZXRTb3VuZElkcyhpZCk7XG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxpZC5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICAgICAgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRbaV0pO1xuXG4gICAgICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgICAgICBzb3VuZC5fdm9sdW1lID0gdm9sO1xuXG4gICAgICAgICAgICAvLyBTdG9wIGN1cnJlbnRseSBydW5uaW5nIGZhZGVzLlxuICAgICAgICAgICAgaWYgKCFhcmdzWzJdKSB7XG4gICAgICAgICAgICAgIHNlbGYuX3N0b3BGYWRlKGlkW2ldKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmICFzb3VuZC5fbXV0ZWQpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZSh2b2wsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfSBlbHNlIGlmIChzb3VuZC5fbm9kZSAmJiAhc291bmQuX211dGVkKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLnZvbHVtZSA9IHZvbCAqIEhvd2xlci52b2x1bWUoKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgc2VsZi5fZW1pdCgndm9sdW1lJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kID0gaWQgPyBzZWxmLl9zb3VuZEJ5SWQoaWQpIDogc2VsZi5fc291bmRzWzBdO1xuICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fdm9sdW1lIDogMDtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEZhZGUgYSBjdXJyZW50bHkgcGxheWluZyBzb3VuZCBiZXR3ZWVuIHR3byB2b2x1bWVzIChpZiBubyBpZCBpcyBwYXNzZWQsIGFsbCBzb3VuZHMgd2lsbCBmYWRlKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGZyb20gVGhlIHZhbHVlIHRvIGZhZGUgZnJvbSAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSB0byAgIFRoZSB2b2x1bWUgdG8gZmFkZSB0byAoMC4wIHRvIDEuMCkuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBsZW4gIFRpbWUgaW4gbWlsbGlzZWNvbmRzIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgIFRoZSBzb3VuZCBpZCAob21pdCB0byBmYWRlIGFsbCBzb3VuZHMpLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgZmFkZTogZnVuY3Rpb24oZnJvbSwgdG8sIGxlbiwgaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBmYWRlIHdoZW4gY2FwYWJsZS5cbiAgICAgIGlmIChzZWxmLl9zdGF0ZSAhPT0gJ2xvYWRlZCcgfHwgc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgZXZlbnQ6ICdmYWRlJyxcbiAgICAgICAgICBhY3Rpb246IGZ1bmN0aW9uKCkge1xuICAgICAgICAgICAgc2VsZi5mYWRlKGZyb20sIHRvLCBsZW4sIGlkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICAvLyBNYWtlIHN1cmUgdGhlIHRvL2Zyb20vbGVuIHZhbHVlcyBhcmUgbnVtYmVycy5cbiAgICAgIGZyb20gPSBNYXRoLm1pbihNYXRoLm1heCgwLCBwYXJzZUZsb2F0KGZyb20pKSwgMSk7XG4gICAgICB0byA9IE1hdGgubWluKE1hdGgubWF4KDAsIHBhcnNlRmxvYXQodG8pKSwgMSk7XG4gICAgICBsZW4gPSBwYXJzZUZsb2F0KGxlbik7XG5cbiAgICAgIC8vIFNldCB0aGUgdm9sdW1lIHRvIHRoZSBzdGFydCBwb3NpdGlvbi5cbiAgICAgIHNlbGYudm9sdW1lKGZyb20sIGlkKTtcblxuICAgICAgLy8gRmFkZSB0aGUgdm9sdW1lIG9mIG9uZSBvciBhbGwgc291bmRzLlxuICAgICAgdmFyIGlkcyA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgICAgLy8gQ3JlYXRlIGEgbGluZWFyIGZhZGUgb3IgZmFsbCBiYWNrIHRvIHRpbWVvdXRzIHdpdGggSFRNTDUgQXVkaW8uXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIC8vIFN0b3AgdGhlIHByZXZpb3VzIGZhZGUgaWYgbm8gc3ByaXRlIGlzIGJlaW5nIHVzZWQgKG90aGVyd2lzZSwgdm9sdW1lIGhhbmRsZXMgdGhpcykuXG4gICAgICAgICAgaWYgKCFpZCkge1xuICAgICAgICAgICAgc2VsZi5fc3RvcEZhZGUoaWRzW2ldKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBJZiB3ZSBhcmUgdXNpbmcgV2ViIEF1ZGlvLCBsZXQgdGhlIG5hdGl2ZSBtZXRob2RzIGRvIHRoZSBhY3R1YWwgZmFkZS5cbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgIXNvdW5kLl9tdXRlZCkge1xuICAgICAgICAgICAgdmFyIGN1cnJlbnRUaW1lID0gSG93bGVyLmN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgICAgIHZhciBlbmQgPSBjdXJyZW50VGltZSArIChsZW4gLyAxMDAwKTtcbiAgICAgICAgICAgIHNvdW5kLl92b2x1bWUgPSBmcm9tO1xuICAgICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5zZXRWYWx1ZUF0VGltZShmcm9tLCBjdXJyZW50VGltZSk7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRvLCBlbmQpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX3N0YXJ0RmFkZUludGVydmFsKHNvdW5kLCBmcm9tLCB0bywgbGVuLCBpZHNbaV0sIHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBTdGFydHMgdGhlIGludGVybmFsIGludGVydmFsIHRvIGZhZGUgYSBzb3VuZC5cbiAgICAgKiBAcGFyYW0gIHtPYmplY3R9IHNvdW5kIFJlZmVyZW5jZSB0byBzb3VuZCB0byBmYWRlLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gZnJvbSBUaGUgdmFsdWUgdG8gZmFkZSBmcm9tICgwLjAgdG8gMS4wKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHRvICAgVGhlIHZvbHVtZSB0byBmYWRlIHRvICgwLjAgdG8gMS4wKS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGxlbiAgVGltZSBpbiBtaWxsaXNlY29uZHMgdG8gZmFkZS5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkICAgVGhlIHNvdW5kIGlkIHRvIGZhZGUuXG4gICAgICogQHBhcmFtICB7Qm9vbGVhbn0gaXNHcm91cCAgIElmIHRydWUsIHNldCB0aGUgdm9sdW1lIG9uIHRoZSBncm91cC5cbiAgICAgKi9cbiAgICBfc3RhcnRGYWRlSW50ZXJ2YWw6IGZ1bmN0aW9uKHNvdW5kLCBmcm9tLCB0bywgbGVuLCBpZCwgaXNHcm91cCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHZvbCA9IGZyb207XG4gICAgICB2YXIgZGlmZiA9IHRvIC0gZnJvbTtcbiAgICAgIHZhciBzdGVwcyA9IE1hdGguYWJzKGRpZmYgLyAwLjAxKTtcbiAgICAgIHZhciBzdGVwTGVuID0gTWF0aC5tYXgoNCwgKHN0ZXBzID4gMCkgPyBsZW4gLyBzdGVwcyA6IGxlbik7XG4gICAgICB2YXIgbGFzdFRpY2sgPSBEYXRlLm5vdygpO1xuXG4gICAgICAvLyBTdG9yZSB0aGUgdmFsdWUgYmVpbmcgZmFkZWQgdG8uXG4gICAgICBzb3VuZC5fZmFkZVRvID0gdG87XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgdm9sdW1lIHZhbHVlIG9uIGVhY2ggaW50ZXJ2YWwgdGljay5cbiAgICAgIHNvdW5kLl9pbnRlcnZhbCA9IHNldEludGVydmFsKGZ1bmN0aW9uKCkge1xuICAgICAgICAvLyBVcGRhdGUgdGhlIHZvbHVtZSBiYXNlZCBvbiB0aGUgdGltZSBzaW5jZSB0aGUgbGFzdCB0aWNrLlxuICAgICAgICB2YXIgdGljayA9IChEYXRlLm5vdygpIC0gbGFzdFRpY2spIC8gbGVuO1xuICAgICAgICBsYXN0VGljayA9IERhdGUubm93KCk7XG4gICAgICAgIHZvbCArPSBkaWZmICogdGljaztcblxuICAgICAgICAvLyBSb3VuZCB0byB3aXRoaW4gMiBkZWNpbWFsIHBvaW50cy5cbiAgICAgICAgdm9sID0gTWF0aC5yb3VuZCh2b2wgKiAxMDApIC8gMTAwO1xuXG4gICAgICAgIC8vIE1ha2Ugc3VyZSB0aGUgdm9sdW1lIGlzIGluIHRoZSByaWdodCBib3VuZHMuXG4gICAgICAgIGlmIChkaWZmIDwgMCkge1xuICAgICAgICAgIHZvbCA9IE1hdGgubWF4KHRvLCB2b2wpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHZvbCA9IE1hdGgubWluKHRvLCB2b2wpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gQ2hhbmdlIHRoZSB2b2x1bWUuXG4gICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgIHNvdW5kLl92b2x1bWUgPSB2b2w7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2VsZi52b2x1bWUodm9sLCBzb3VuZC5faWQsIHRydWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gU2V0IHRoZSBncm91cCdzIHZvbHVtZS5cbiAgICAgICAgaWYgKGlzR3JvdXApIHtcbiAgICAgICAgICBzZWxmLl92b2x1bWUgPSB2b2w7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBXaGVuIHRoZSBmYWRlIGlzIGNvbXBsZXRlLCBzdG9wIGl0IGFuZCBmaXJlIGV2ZW50LlxuICAgICAgICBpZiAoKHRvIDwgZnJvbSAmJiB2b2wgPD0gdG8pIHx8ICh0byA+IGZyb20gJiYgdm9sID49IHRvKSkge1xuICAgICAgICAgIGNsZWFySW50ZXJ2YWwoc291bmQuX2ludGVydmFsKTtcbiAgICAgICAgICBzb3VuZC5faW50ZXJ2YWwgPSBudWxsO1xuICAgICAgICAgIHNvdW5kLl9mYWRlVG8gPSBudWxsO1xuICAgICAgICAgIHNlbGYudm9sdW1lKHRvLCBzb3VuZC5faWQpO1xuICAgICAgICAgIHNlbGYuX2VtaXQoJ2ZhZGUnLCBzb3VuZC5faWQpO1xuICAgICAgICB9XG4gICAgICB9LCBzdGVwTGVuKTtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogSW50ZXJuYWwgbWV0aG9kIHRoYXQgc3RvcHMgdGhlIGN1cnJlbnRseSBwbGF5aW5nIGZhZGUgd2hlblxuICAgICAqIGEgbmV3IGZhZGUgc3RhcnRzLCB2b2x1bWUgaXMgY2hhbmdlZCBvciB0aGUgc291bmQgaXMgc3RvcHBlZC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFRoZSBzb3VuZCBpZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9zdG9wRmFkZTogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG5cbiAgICAgIGlmIChzb3VuZCAmJiBzb3VuZC5faW50ZXJ2YWwpIHtcbiAgICAgICAgaWYgKHNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgc291bmQuX25vZGUuZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXMoSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIH1cblxuICAgICAgICBjbGVhckludGVydmFsKHNvdW5kLl9pbnRlcnZhbCk7XG4gICAgICAgIHNvdW5kLl9pbnRlcnZhbCA9IG51bGw7XG4gICAgICAgIHNlbGYudm9sdW1lKHNvdW5kLl9mYWRlVG8sIGlkKTtcbiAgICAgICAgc291bmQuX2ZhZGVUbyA9IG51bGw7XG4gICAgICAgIHNlbGYuX2VtaXQoJ2ZhZGUnLCBpZCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBHZXQvc2V0IHRoZSBsb29wIHBhcmFtZXRlciBvbiBhIHNvdW5kLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICBsb29wKCkgLT4gUmV0dXJucyB0aGUgZ3JvdXAncyBsb29wIHZhbHVlLlxuICAgICAqICAgbG9vcChpZCkgLT4gUmV0dXJucyB0aGUgc291bmQgaWQncyBsb29wIHZhbHVlLlxuICAgICAqICAgbG9vcChsb29wKSAtPiBTZXRzIHRoZSBsb29wIHZhbHVlIGZvciBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIGxvb3AobG9vcCwgaWQpIC0+IFNldHMgdGhlIGxvb3AgdmFsdWUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvQm9vbGVhbn0gUmV0dXJucyBzZWxmIG9yIGN1cnJlbnQgbG9vcCB2YWx1ZS5cbiAgICAgKi9cbiAgICBsb29wOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIGxvb3AsIGlkLCBzb3VuZDtcblxuICAgICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgZm9yIGxvb3AgYW5kIGlkLlxuICAgICAgaWYgKGFyZ3MubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIC8vIFJldHVybiB0aGUgZ3JvdSdzIGxvb3AgdmFsdWUuXG4gICAgICAgIHJldHVybiBzZWxmLl9sb29wO1xuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgICBpZiAodHlwZW9mIGFyZ3NbMF0gPT09ICdib29sZWFuJykge1xuICAgICAgICAgIGxvb3AgPSBhcmdzWzBdO1xuICAgICAgICAgIHNlbGYuX2xvb3AgPSBsb29wO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFJldHVybiB0aGlzIHNvdW5kJ3MgbG9vcCB2YWx1ZS5cbiAgICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChwYXJzZUludChhcmdzWzBdLCAxMCkpO1xuICAgICAgICAgIHJldHVybiBzb3VuZCA/IHNvdW5kLl9sb29wIDogZmFsc2U7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDIpIHtcbiAgICAgICAgbG9vcCA9IGFyZ3NbMF07XG4gICAgICAgIGlkID0gcGFyc2VJbnQoYXJnc1sxXSwgMTApO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpZCBpcyBwYXNzZWQsIGdldCBhbGwgSUQncyB0byBiZSBsb29wZWQuXG4gICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgICAgZm9yICh2YXIgaT0wOyBpPGlkcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZHNbaV0pO1xuXG4gICAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAgIHNvdW5kLl9sb29wID0gbG9vcDtcbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgc291bmQuX25vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcCA9IGxvb3A7XG4gICAgICAgICAgICBpZiAobG9vcCkge1xuICAgICAgICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcFN0YXJ0ID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wRW5kID0gc291bmQuX3N0b3A7XG5cbiAgICAgICAgICAgICAgLy8gSWYgcGxheWluZywgcmVzdGFydCBwbGF5YmFjayB0byBlbnN1cmUgbG9vcGluZyB1cGRhdGVzLlxuICAgICAgICAgICAgICBpZiAoc2VsZi5wbGF5aW5nKGlkc1tpXSkpIHtcbiAgICAgICAgICAgICAgICBzZWxmLnBhdXNlKGlkc1tpXSwgdHJ1ZSk7XG4gICAgICAgICAgICAgICAgc2VsZi5wbGF5KGlkc1tpXSwgdHJ1ZSk7XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldC9zZXQgdGhlIHBsYXliYWNrIHJhdGUgb2YgYSBzb3VuZC4gVGhpcyBtZXRob2QgY2FuIG9wdGlvbmFsbHkgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgICAqICAgcmF0ZSgpIC0+IFJldHVybnMgdGhlIGZpcnN0IHNvdW5kIG5vZGUncyBjdXJyZW50IHBsYXliYWNrIHJhdGUuXG4gICAgICogICByYXRlKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIGN1cnJlbnQgcGxheWJhY2sgcmF0ZS5cbiAgICAgKiAgIHJhdGUocmF0ZSkgLT4gU2V0cyB0aGUgcGxheWJhY2sgcmF0ZSBvZiBhbGwgc291bmRzIGluIHRoaXMgSG93bCBncm91cC5cbiAgICAgKiAgIHJhdGUocmF0ZSwgaWQpIC0+IFNldHMgdGhlIHBsYXliYWNrIHJhdGUgb2YgcGFzc2VkIHNvdW5kIGlkLlxuICAgICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgcGxheWJhY2sgcmF0ZS5cbiAgICAgKi9cbiAgICByYXRlOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBhcmdzID0gYXJndW1lbnRzO1xuICAgICAgdmFyIHJhdGUsIGlkO1xuXG4gICAgICAvLyBEZXRlcm1pbmUgdGhlIHZhbHVlcyBiYXNlZCBvbiBhcmd1bWVudHMuXG4gICAgICBpZiAoYXJncy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgLy8gV2Ugd2lsbCBzaW1wbHkgcmV0dXJuIHRoZSBjdXJyZW50IHJhdGUgb2YgdGhlIGZpcnN0IG5vZGUuXG4gICAgICAgIGlkID0gc2VsZi5fc291bmRzWzBdLl9pZDtcbiAgICAgIH0gZWxzZSBpZiAoYXJncy5sZW5ndGggPT09IDEpIHtcbiAgICAgICAgLy8gRmlyc3QgY2hlY2sgaWYgdGhpcyBpcyBhbiBJRCwgYW5kIGlmIG5vdCwgYXNzdW1lIGl0IGlzIGEgbmV3IHJhdGUgdmFsdWUuXG4gICAgICAgIHZhciBpZHMgPSBzZWxmLl9nZXRTb3VuZElkcygpO1xuICAgICAgICB2YXIgaW5kZXggPSBpZHMuaW5kZXhPZihhcmdzWzBdKTtcbiAgICAgICAgaWYgKGluZGV4ID49IDApIHtcbiAgICAgICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMF0sIDEwKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByYXRlID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgICByYXRlID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFVwZGF0ZSB0aGUgcGxheWJhY2sgcmF0ZSBvciByZXR1cm4gdGhlIGN1cnJlbnQgdmFsdWUuXG4gICAgICB2YXIgc291bmQ7XG4gICAgICBpZiAodHlwZW9mIHJhdGUgPT09ICdudW1iZXInKSB7XG4gICAgICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIHBsYXliYWNrIHJhdGUgd2hlbiBjYXBhYmxlLlxuICAgICAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSB7XG4gICAgICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgICAgICBldmVudDogJ3JhdGUnLFxuICAgICAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICAgICAgc2VsZi5yYXRlLmFwcGx5KHNlbGYsIGFyZ3MpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuXG4gICAgICAgICAgcmV0dXJuIHNlbGY7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBTZXQgdGhlIGdyb3VwIHJhdGUuXG4gICAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgc2VsZi5fcmF0ZSA9IHJhdGU7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBVcGRhdGUgb25lIG9yIGFsbCB2b2x1bWVzLlxuICAgICAgICBpZCA9IHNlbGYuX2dldFNvdW5kSWRzKGlkKTtcbiAgICAgICAgZm9yICh2YXIgaT0wOyBpPGlkLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZFtpXSk7XG5cbiAgICAgICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgICAgIC8vIEtlZXAgdHJhY2sgb2Ygb3VyIHBvc2l0aW9uIHdoZW4gdGhlIHJhdGUgY2hhbmdlZCBhbmQgdXBkYXRlIHRoZSBwbGF5YmFja1xuICAgICAgICAgICAgLy8gc3RhcnQgcG9zaXRpb24gc28gd2UgY2FuIHByb3Blcmx5IGFkanVzdCB0aGUgc2VlayBwb3NpdGlvbiBmb3IgdGltZSBlbGFwc2VkLlxuICAgICAgICAgICAgaWYgKHNlbGYucGxheWluZyhpZFtpXSkpIHtcbiAgICAgICAgICAgICAgc291bmQuX3JhdGVTZWVrID0gc2VsZi5zZWVrKGlkW2ldKTtcbiAgICAgICAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IHNlbGYuX3dlYkF1ZGlvID8gSG93bGVyLmN0eC5jdXJyZW50VGltZSA6IHNvdW5kLl9wbGF5U3RhcnQ7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBzb3VuZC5fcmF0ZSA9IHJhdGU7XG5cbiAgICAgICAgICAgIC8vIENoYW5nZSB0aGUgcGxheWJhY2sgcmF0ZS5cbiAgICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiBzb3VuZC5fbm9kZSAmJiBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLnBsYXliYWNrUmF0ZS5zZXRWYWx1ZUF0VGltZShyYXRlLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgIH0gZWxzZSBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgICAgc291bmQuX25vZGUucGxheWJhY2tSYXRlID0gcmF0ZTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgLy8gUmVzZXQgdGhlIHRpbWVycy5cbiAgICAgICAgICAgIHZhciBzZWVrID0gc2VsZi5zZWVrKGlkW2ldKTtcbiAgICAgICAgICAgIHZhciBkdXJhdGlvbiA9ICgoc2VsZi5fc3ByaXRlW3NvdW5kLl9zcHJpdGVdWzBdICsgc2VsZi5fc3ByaXRlW3NvdW5kLl9zcHJpdGVdWzFdKSAvIDEwMDApIC0gc2VlaztcbiAgICAgICAgICAgIHZhciB0aW1lb3V0ID0gKGR1cmF0aW9uICogMTAwMCkgLyBNYXRoLmFicyhzb3VuZC5fcmF0ZSk7XG5cbiAgICAgICAgICAgIC8vIFN0YXJ0IGEgbmV3IGVuZCB0aW1lciBpZiBzb3VuZCBpcyBhbHJlYWR5IHBsYXlpbmcuXG4gICAgICAgICAgICBpZiAoc2VsZi5fZW5kVGltZXJzW2lkW2ldXSB8fCAhc291bmQuX3BhdXNlZCkge1xuICAgICAgICAgICAgICBzZWxmLl9jbGVhclRpbWVyKGlkW2ldKTtcbiAgICAgICAgICAgICAgc2VsZi5fZW5kVGltZXJzW2lkW2ldXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdyYXRlJywgc291bmQuX2lkKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkKTtcbiAgICAgICAgcmV0dXJuIHNvdW5kID8gc291bmQuX3JhdGUgOiBzZWxmLl9yYXRlO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogR2V0L3NldCB0aGUgc2VlayBwb3NpdGlvbiBvZiBhIHNvdW5kLiBUaGlzIG1ldGhvZCBjYW4gb3B0aW9uYWxseSB0YWtlIDAsIDEgb3IgMiBhcmd1bWVudHMuXG4gICAgICogICBzZWVrKCkgLT4gUmV0dXJucyB0aGUgZmlyc3Qgc291bmQgbm9kZSdzIGN1cnJlbnQgc2VlayBwb3NpdGlvbi5cbiAgICAgKiAgIHNlZWsoaWQpIC0+IFJldHVybnMgdGhlIHNvdW5kIGlkJ3MgY3VycmVudCBzZWVrIHBvc2l0aW9uLlxuICAgICAqICAgc2VlayhzZWVrKSAtPiBTZXRzIHRoZSBzZWVrIHBvc2l0aW9uIG9mIHRoZSBmaXJzdCBzb3VuZCBub2RlLlxuICAgICAqICAgc2VlayhzZWVrLCBpZCkgLT4gU2V0cyB0aGUgc2VlayBwb3NpdGlvbiBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAgICogQHJldHVybiB7SG93bC9OdW1iZXJ9IFJldHVybnMgc2VsZiBvciB0aGUgY3VycmVudCBzZWVrIHBvc2l0aW9uLlxuICAgICAqL1xuICAgIHNlZWs6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGFyZ3MgPSBhcmd1bWVudHM7XG4gICAgICB2YXIgc2VlaywgaWQ7XG5cbiAgICAgIC8vIERldGVybWluZSB0aGUgdmFsdWVzIGJhc2VkIG9uIGFyZ3VtZW50cy5cbiAgICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgICAvLyBXZSB3aWxsIHNpbXBseSByZXR1cm4gdGhlIGN1cnJlbnQgcG9zaXRpb24gb2YgdGhlIGZpcnN0IG5vZGUuXG4gICAgICAgIGlmIChzZWxmLl9zb3VuZHMubGVuZ3RoKSB7XG4gICAgICAgICAgaWQgPSBzZWxmLl9zb3VuZHNbMF0uX2lkO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGFyZ3MubGVuZ3RoID09PSAxKSB7XG4gICAgICAgIC8vIEZpcnN0IGNoZWNrIGlmIHRoaXMgaXMgYW4gSUQsIGFuZCBpZiBub3QsIGFzc3VtZSBpdCBpcyBhIG5ldyBzZWVrIHBvc2l0aW9uLlxuICAgICAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoKTtcbiAgICAgICAgdmFyIGluZGV4ID0gaWRzLmluZGV4T2YoYXJnc1swXSk7XG4gICAgICAgIGlmIChpbmRleCA+PSAwKSB7XG4gICAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzBdLCAxMCk7XG4gICAgICAgIH0gZWxzZSBpZiAoc2VsZi5fc291bmRzLmxlbmd0aCkge1xuICAgICAgICAgIGlkID0gc2VsZi5fc291bmRzWzBdLl9pZDtcbiAgICAgICAgICBzZWVrID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgICBzZWVrID0gcGFyc2VGbG9hdChhcmdzWzBdKTtcbiAgICAgICAgaWQgPSBwYXJzZUludChhcmdzWzFdLCAxMCk7XG4gICAgICB9XG5cbiAgICAgIC8vIElmIHRoZXJlIGlzIG5vIElELCBiYWlsIG91dC5cbiAgICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHJldHVybiAwO1xuICAgICAgfVxuXG4gICAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIHNlZWsgd2hlbiBjYXBhYmxlLlxuICAgICAgaWYgKHR5cGVvZiBzZWVrID09PSAnbnVtYmVyJyAmJiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnIHx8IHNlbGYuX3BsYXlMb2NrKSkge1xuICAgICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgICBldmVudDogJ3NlZWsnLFxuICAgICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICBzZWxmLnNlZWsuYXBwbHkoc2VsZiwgYXJncyk7XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcblxuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gR2V0IHRoZSBzb3VuZC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICBpZiAodHlwZW9mIHNlZWsgPT09ICdudW1iZXInICYmIHNlZWsgPj0gMCkge1xuICAgICAgICAgIC8vIFBhdXNlIHRoZSBzb3VuZCBhbmQgdXBkYXRlIHBvc2l0aW9uIGZvciByZXN0YXJ0aW5nIHBsYXliYWNrLlxuICAgICAgICAgIHZhciBwbGF5aW5nID0gc2VsZi5wbGF5aW5nKGlkKTtcbiAgICAgICAgICBpZiAocGxheWluZykge1xuICAgICAgICAgICAgc2VsZi5wYXVzZShpZCwgdHJ1ZSk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gTW92ZSB0aGUgcG9zaXRpb24gb2YgdGhlIHRyYWNrIGFuZCBjYW5jZWwgdGltZXIuXG4gICAgICAgICAgc291bmQuX3NlZWsgPSBzZWVrO1xuICAgICAgICAgIHNvdW5kLl9lbmRlZCA9IGZhbHNlO1xuICAgICAgICAgIHNlbGYuX2NsZWFyVGltZXIoaWQpO1xuXG4gICAgICAgICAgLy8gVXBkYXRlIHRoZSBzZWVrIHBvc2l0aW9uIGZvciBIVE1MNSBBdWRpby5cbiAgICAgICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvICYmIHNvdW5kLl9ub2RlICYmICFpc05hTihzb3VuZC5fbm9kZS5kdXJhdGlvbikpIHtcbiAgICAgICAgICAgIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lID0gc2VlaztcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBTZWVrIGFuZCBlbWl0IHdoZW4gcmVhZHkuXG4gICAgICAgICAgdmFyIHNlZWtBbmRFbWl0ID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAvLyBSZXN0YXJ0IHRoZSBwbGF5YmFjayBpZiB0aGUgc291bmQgd2FzIHBsYXlpbmcuXG4gICAgICAgICAgICBpZiAocGxheWluZykge1xuICAgICAgICAgICAgICBzZWxmLnBsYXkoaWQsIHRydWUpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBzZWxmLl9lbWl0KCdzZWVrJywgaWQpO1xuICAgICAgICAgIH07XG5cbiAgICAgICAgICAvLyBXYWl0IGZvciB0aGUgcGxheSBsb2NrIHRvIGJlIHVuc2V0IGJlZm9yZSBlbWl0dGluZyAoSFRNTDUgQXVkaW8pLlxuICAgICAgICAgIGlmIChwbGF5aW5nICYmICFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgdmFyIGVtaXRTZWVrID0gZnVuY3Rpb24oKSB7XG4gICAgICAgICAgICAgIGlmICghc2VsZi5fcGxheUxvY2spIHtcbiAgICAgICAgICAgICAgICBzZWVrQW5kRW1pdCgpO1xuICAgICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICAgIHNldFRpbWVvdXQoZW1pdFNlZWssIDApO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9O1xuICAgICAgICAgICAgc2V0VGltZW91dChlbWl0U2VlaywgMCk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHNlZWtBbmRFbWl0KCk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIGlmIChzZWxmLl93ZWJBdWRpbykge1xuICAgICAgICAgICAgdmFyIHJlYWxUaW1lID0gc2VsZi5wbGF5aW5nKGlkKSA/IEhvd2xlci5jdHguY3VycmVudFRpbWUgLSBzb3VuZC5fcGxheVN0YXJ0IDogMDtcbiAgICAgICAgICAgIHZhciByYXRlU2VlayA9IHNvdW5kLl9yYXRlU2VlayA/IHNvdW5kLl9yYXRlU2VlayAtIHNvdW5kLl9zZWVrIDogMDtcbiAgICAgICAgICAgIHJldHVybiBzb3VuZC5fc2VlayArIChyYXRlU2VlayArIHJlYWxUaW1lICogTWF0aC5hYnMoc291bmQuX3JhdGUpKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgcmV0dXJuIHNvdW5kLl9ub2RlLmN1cnJlbnRUaW1lO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogQ2hlY2sgaWYgYSBzcGVjaWZpYyBzb3VuZCBpcyBjdXJyZW50bHkgcGxheWluZyBvciBub3QgKGlmIGlkIGlzIHByb3ZpZGVkKSwgb3IgY2hlY2sgaWYgYXQgbGVhc3Qgb25lIG9mIHRoZSBzb3VuZHMgaW4gdGhlIGdyb3VwIGlzIHBsYXlpbmcgb3Igbm90LlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gIGlkIFRoZSBzb3VuZCBpZCB0byBjaGVjay4gSWYgbm9uZSBpcyBwYXNzZWQsIHRoZSB3aG9sZSBzb3VuZCBncm91cCBpcyBjaGVja2VkLlxuICAgICAqIEByZXR1cm4ge0Jvb2xlYW59IFRydWUgaWYgcGxheWluZyBhbmQgZmFsc2UgaWYgbm90LlxuICAgICAqL1xuICAgIHBsYXlpbmc6IGZ1bmN0aW9uKGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIENoZWNrIHRoZSBwYXNzZWQgc291bmQgSUQgKGlmIGFueSkuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAnbnVtYmVyJykge1xuICAgICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWQpO1xuICAgICAgICByZXR1cm4gc291bmQgPyAhc291bmQuX3BhdXNlZCA6IGZhbHNlO1xuICAgICAgfVxuXG4gICAgICAvLyBPdGhlcndpc2UsIGxvb3AgdGhyb3VnaCBhbGwgc291bmRzIGFuZCBjaGVjayBpZiBhbnkgYXJlIHBsYXlpbmcuXG4gICAgICBmb3IgKHZhciBpPTA7IGk8c2VsZi5fc291bmRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmICghc2VsZi5fc291bmRzW2ldLl9wYXVzZWQpIHtcbiAgICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldCB0aGUgZHVyYXRpb24gb2YgdGhpcyBzb3VuZC4gUGFzc2luZyBhIHNvdW5kIGlkIHdpbGwgcmV0dXJuIHRoZSBzcHJpdGUgZHVyYXRpb24uXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgaWQgdG8gY2hlY2suIElmIG5vbmUgaXMgcGFzc2VkLCByZXR1cm4gZnVsbCBzb3VyY2UgZHVyYXRpb24uXG4gICAgICogQHJldHVybiB7TnVtYmVyfSBBdWRpbyBkdXJhdGlvbiBpbiBzZWNvbmRzLlxuICAgICAqL1xuICAgIGR1cmF0aW9uOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGR1cmF0aW9uID0gc2VsZi5fZHVyYXRpb247XG5cbiAgICAgIC8vIElmIHdlIHBhc3MgYW4gSUQsIGdldCB0aGUgc291bmQgYW5kIHJldHVybiB0aGUgc3ByaXRlIGxlbmd0aC5cbiAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICBpZiAoc291bmQpIHtcbiAgICAgICAgZHVyYXRpb24gPSBzZWxmLl9zcHJpdGVbc291bmQuX3Nwcml0ZV1bMV0gLyAxMDAwO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gZHVyYXRpb247XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybnMgdGhlIGN1cnJlbnQgbG9hZGVkIHN0YXRlIG9mIHRoaXMgSG93bC5cbiAgICAgKiBAcmV0dXJuIHtTdHJpbmd9ICd1bmxvYWRlZCcsICdsb2FkaW5nJywgJ2xvYWRlZCdcbiAgICAgKi9cbiAgICBzdGF0ZTogZnVuY3Rpb24oKSB7XG4gICAgICByZXR1cm4gdGhpcy5fc3RhdGU7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFVubG9hZCBhbmQgZGVzdHJveSB0aGUgY3VycmVudCBIb3dsIG9iamVjdC5cbiAgICAgKiBUaGlzIHdpbGwgaW1tZWRpYXRlbHkgc3RvcCBhbGwgc291bmQgaW5zdGFuY2VzIGF0dGFjaGVkIHRvIHRoaXMgZ3JvdXAuXG4gICAgICovXG4gICAgdW5sb2FkOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gU3RvcCBwbGF5aW5nIGFueSBhY3RpdmUgc291bmRzLlxuICAgICAgdmFyIHNvdW5kcyA9IHNlbGYuX3NvdW5kcztcbiAgICAgIGZvciAodmFyIGk9MDsgaTxzb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgLy8gU3RvcCB0aGUgc291bmQgaWYgaXQgaXMgY3VycmVudGx5IHBsYXlpbmcuXG4gICAgICAgIGlmICghc291bmRzW2ldLl9wYXVzZWQpIHtcbiAgICAgICAgICBzZWxmLnN0b3Aoc291bmRzW2ldLl9pZCk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBSZW1vdmUgdGhlIHNvdXJjZSBvciBkaXNjb25uZWN0LlxuICAgICAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICAgICAgLy8gU2V0IHRoZSBzb3VyY2UgdG8gMC1zZWNvbmQgc2lsZW5jZSB0byBzdG9wIGFueSBkb3dubG9hZGluZyAoZXhjZXB0IGluIElFKS5cbiAgICAgICAgICBzZWxmLl9jbGVhclNvdW5kKHNvdW5kc1tpXS5fbm9kZSk7XG5cbiAgICAgICAgICAvLyBSZW1vdmUgYW55IGV2ZW50IGxpc3RlbmVycy5cbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZXJyb3InLCBzb3VuZHNbaV0uX2Vycm9yRm4sIGZhbHNlKTtcbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcihIb3dsZXIuX2NhblBsYXlFdmVudCwgc291bmRzW2ldLl9sb2FkRm4sIGZhbHNlKTtcbiAgICAgICAgICBzb3VuZHNbaV0uX25vZGUucmVtb3ZlRXZlbnRMaXN0ZW5lcignZW5kZWQnLCBzb3VuZHNbaV0uX2VuZEZuLCBmYWxzZSk7XG5cbiAgICAgICAgICAvLyBSZWxlYXNlIHRoZSBBdWRpbyBvYmplY3QgYmFjayB0byB0aGUgcG9vbC5cbiAgICAgICAgICBIb3dsZXIuX3JlbGVhc2VIdG1sNUF1ZGlvKHNvdW5kc1tpXS5fbm9kZSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBFbXB0eSBvdXQgYWxsIG9mIHRoZSBub2Rlcy5cbiAgICAgICAgZGVsZXRlIHNvdW5kc1tpXS5fbm9kZTtcblxuICAgICAgICAvLyBNYWtlIHN1cmUgYWxsIHRpbWVycyBhcmUgY2xlYXJlZCBvdXQuXG4gICAgICAgIHNlbGYuX2NsZWFyVGltZXIoc291bmRzW2ldLl9pZCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFJlbW92ZSB0aGUgcmVmZXJlbmNlcyBpbiB0aGUgZ2xvYmFsIEhvd2xlciBvYmplY3QuXG4gICAgICB2YXIgaW5kZXggPSBIb3dsZXIuX2hvd2xzLmluZGV4T2Yoc2VsZik7XG4gICAgICBpZiAoaW5kZXggPj0gMCkge1xuICAgICAgICBIb3dsZXIuX2hvd2xzLnNwbGljZShpbmRleCwgMSk7XG4gICAgICB9XG5cbiAgICAgIC8vIERlbGV0ZSB0aGlzIHNvdW5kIGZyb20gdGhlIGNhY2hlIChpZiBubyBvdGhlciBIb3dsIGlzIHVzaW5nIGl0KS5cbiAgICAgIHZhciByZW1DYWNoZSA9IHRydWU7XG4gICAgICBmb3IgKGk9MDsgaTxIb3dsZXIuX2hvd2xzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGlmIChIb3dsZXIuX2hvd2xzW2ldLl9zcmMgPT09IHNlbGYuX3NyYyB8fCBzZWxmLl9zcmMuaW5kZXhPZihIb3dsZXIuX2hvd2xzW2ldLl9zcmMpID49IDApIHtcbiAgICAgICAgICByZW1DYWNoZSA9IGZhbHNlO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChjYWNoZSAmJiByZW1DYWNoZSkge1xuICAgICAgICBkZWxldGUgY2FjaGVbc2VsZi5fc3JjXTtcbiAgICAgIH1cblxuICAgICAgLy8gQ2xlYXIgZ2xvYmFsIGVycm9ycy5cbiAgICAgIEhvd2xlci5ub0F1ZGlvID0gZmFsc2U7XG5cbiAgICAgIC8vIENsZWFyIG91dCBgc2VsZmAuXG4gICAgICBzZWxmLl9zdGF0ZSA9ICd1bmxvYWRlZCc7XG4gICAgICBzZWxmLl9zb3VuZHMgPSBbXTtcbiAgICAgIHNlbGYgPSBudWxsO1xuXG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTGlzdGVuIHRvIGEgY3VzdG9tIGV2ZW50LlxuICAgICAqIEBwYXJhbSAge1N0cmluZ30gICBldmVudCBFdmVudCBuYW1lLlxuICAgICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBmbiAgICBMaXN0ZW5lciB0byBjYWxsLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gICBpZCAgICAob3B0aW9uYWwpIE9ubHkgbGlzdGVuIHRvIGV2ZW50cyBmb3IgdGhpcyBzb3VuZC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgb25jZSAgKElOVEVSTkFMKSBNYXJrcyBldmVudCB0byBmaXJlIG9ubHkgb25jZS5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG9uOiBmdW5jdGlvbihldmVudCwgZm4sIGlkLCBvbmNlKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgZXZlbnRzID0gc2VsZlsnX29uJyArIGV2ZW50XTtcblxuICAgICAgaWYgKHR5cGVvZiBmbiA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgICBldmVudHMucHVzaChvbmNlID8ge2lkOiBpZCwgZm46IGZuLCBvbmNlOiBvbmNlfSA6IHtpZDogaWQsIGZuOiBmbn0pO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmVtb3ZlIGEgY3VzdG9tIGV2ZW50LiBDYWxsIHdpdGhvdXQgcGFyYW1ldGVycyB0byByZW1vdmUgYWxsIGV2ZW50cy5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9ICAgZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gZm4gICAgTGlzdGVuZXIgdG8gcmVtb3ZlLiBMZWF2ZSBlbXB0eSB0byByZW1vdmUgYWxsLlxuICAgICAqIEBwYXJhbSAge051bWJlcn0gICBpZCAgICAob3B0aW9uYWwpIE9ubHkgcmVtb3ZlIGV2ZW50cyBmb3IgdGhpcyBzb3VuZC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIG9mZjogZnVuY3Rpb24oZXZlbnQsIGZuLCBpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGV2ZW50cyA9IHNlbGZbJ19vbicgKyBldmVudF07XG4gICAgICB2YXIgaSA9IDA7XG5cbiAgICAgIC8vIEFsbG93IHBhc3NpbmcganVzdCBhbiBldmVudCBhbmQgSUQuXG4gICAgICBpZiAodHlwZW9mIGZuID09PSAnbnVtYmVyJykge1xuICAgICAgICBpZCA9IGZuO1xuICAgICAgICBmbiA9IG51bGw7XG4gICAgICB9XG5cbiAgICAgIGlmIChmbiB8fCBpZCkge1xuICAgICAgICAvLyBMb29wIHRocm91Z2ggZXZlbnQgc3RvcmUgYW5kIHJlbW92ZSB0aGUgcGFzc2VkIGZ1bmN0aW9uLlxuICAgICAgICBmb3IgKGk9MDsgaTxldmVudHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICB2YXIgaXNJZCA9IChpZCA9PT0gZXZlbnRzW2ldLmlkKTtcbiAgICAgICAgICBpZiAoZm4gPT09IGV2ZW50c1tpXS5mbiAmJiBpc0lkIHx8ICFmbiAmJiBpc0lkKSB7XG4gICAgICAgICAgICBldmVudHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGV2ZW50KSB7XG4gICAgICAgIC8vIENsZWFyIG91dCBhbGwgZXZlbnRzIG9mIHRoaXMgdHlwZS5cbiAgICAgICAgc2VsZlsnX29uJyArIGV2ZW50XSA9IFtdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gQ2xlYXIgb3V0IGFsbCBldmVudHMgb2YgZXZlcnkgdHlwZS5cbiAgICAgICAgdmFyIGtleXMgPSBPYmplY3Qua2V5cyhzZWxmKTtcbiAgICAgICAgZm9yIChpPTA7IGk8a2V5cy5sZW5ndGg7IGkrKykge1xuICAgICAgICAgIGlmICgoa2V5c1tpXS5pbmRleE9mKCdfb24nKSA9PT0gMCkgJiYgQXJyYXkuaXNBcnJheShzZWxmW2tleXNbaV1dKSkge1xuICAgICAgICAgICAgc2VsZltrZXlzW2ldXSA9IFtdO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTGlzdGVuIHRvIGEgY3VzdG9tIGV2ZW50IGFuZCByZW1vdmUgaXQgb25jZSBmaXJlZC5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9ICAgZXZlbnQgRXZlbnQgbmFtZS5cbiAgICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gZm4gICAgTGlzdGVuZXIgdG8gY2FsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9ICAgaWQgICAgKG9wdGlvbmFsKSBPbmx5IGxpc3RlbiB0byBldmVudHMgZm9yIHRoaXMgc291bmQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBvbmNlOiBmdW5jdGlvbihldmVudCwgZm4sIGlkKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAgIC8vIFNldHVwIHRoZSBldmVudCBsaXN0ZW5lci5cbiAgICAgIHNlbGYub24oZXZlbnQsIGZuLCBpZCwgMSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBFbWl0IGFsbCBldmVudHMgb2YgYSBzcGVjaWZpYyB0eXBlIGFuZCBwYXNzIHRoZSBzb3VuZCBpZC5cbiAgICAgKiBAcGFyYW0gIHtTdHJpbmd9IGV2ZW50IEV2ZW50IG5hbWUuXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAgICBTb3VuZCBJRC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IG1zZyAgIE1lc3NhZ2UgdG8gZ28gd2l0aCBldmVudC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9lbWl0OiBmdW5jdGlvbihldmVudCwgaWQsIG1zZykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGV2ZW50cyA9IHNlbGZbJ19vbicgKyBldmVudF07XG5cbiAgICAgIC8vIExvb3AgdGhyb3VnaCBldmVudCBzdG9yZSBhbmQgZmlyZSBhbGwgZnVuY3Rpb25zLlxuICAgICAgZm9yICh2YXIgaT1ldmVudHMubGVuZ3RoLTE7IGk+PTA7IGktLSkge1xuICAgICAgICAvLyBPbmx5IGZpcmUgdGhlIGxpc3RlbmVyIGlmIHRoZSBjb3JyZWN0IElEIGlzIHVzZWQuXG4gICAgICAgIGlmICghZXZlbnRzW2ldLmlkIHx8IGV2ZW50c1tpXS5pZCA9PT0gaWQgfHwgZXZlbnQgPT09ICdsb2FkJykge1xuICAgICAgICAgIHNldFRpbWVvdXQoZnVuY3Rpb24oZm4pIHtcbiAgICAgICAgICAgIGZuLmNhbGwodGhpcywgaWQsIG1zZyk7XG4gICAgICAgICAgfS5iaW5kKHNlbGYsIGV2ZW50c1tpXS5mbiksIDApO1xuXG4gICAgICAgICAgLy8gSWYgdGhpcyBldmVudCB3YXMgc2V0dXAgd2l0aCBgb25jZWAsIHJlbW92ZSBpdC5cbiAgICAgICAgICBpZiAoZXZlbnRzW2ldLm9uY2UpIHtcbiAgICAgICAgICAgIHNlbGYub2ZmKGV2ZW50LCBldmVudHNbaV0uZm4sIGV2ZW50c1tpXS5pZCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIFBhc3MgdGhlIGV2ZW50IHR5cGUgaW50byBsb2FkIHF1ZXVlIHNvIHRoYXQgaXQgY2FuIGNvbnRpbnVlIHN0ZXBwaW5nLlxuICAgICAgc2VsZi5fbG9hZFF1ZXVlKGV2ZW50KTtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFF1ZXVlIG9mIGFjdGlvbnMgaW5pdGlhdGVkIGJlZm9yZSB0aGUgc291bmQgaGFzIGxvYWRlZC5cbiAgICAgKiBUaGVzZSB3aWxsIGJlIGNhbGxlZCBpbiBzZXF1ZW5jZSwgd2l0aCB0aGUgbmV4dCBvbmx5IGZpcmluZ1xuICAgICAqIGFmdGVyIHRoZSBwcmV2aW91cyBoYXMgZmluaXNoZWQgZXhlY3V0aW5nIChldmVuIGlmIGFzeW5jIGxpa2UgcGxheSkuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfbG9hZFF1ZXVlOiBmdW5jdGlvbihldmVudCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAoc2VsZi5fcXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgICB2YXIgdGFzayA9IHNlbGYuX3F1ZXVlWzBdO1xuXG4gICAgICAgIC8vIFJlbW92ZSB0aGlzIHRhc2sgaWYgYSBtYXRjaGluZyBldmVudCB3YXMgcGFzc2VkLlxuICAgICAgICBpZiAodGFzay5ldmVudCA9PT0gZXZlbnQpIHtcbiAgICAgICAgICBzZWxmLl9xdWV1ZS5zaGlmdCgpO1xuICAgICAgICAgIHNlbGYuX2xvYWRRdWV1ZSgpO1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gUnVuIHRoZSB0YXNrIGlmIG5vIGV2ZW50IHR5cGUgaXMgcGFzc2VkLlxuICAgICAgICBpZiAoIWV2ZW50KSB7XG4gICAgICAgICAgdGFzay5hY3Rpb24oKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogRmlyZWQgd2hlbiBwbGF5YmFjayBlbmRzIGF0IHRoZSBlbmQgb2YgdGhlIGR1cmF0aW9uLlxuICAgICAqIEBwYXJhbSAge1NvdW5kfSBzb3VuZCBUaGUgc291bmQgb2JqZWN0IHRvIHdvcmsgd2l0aC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9lbmRlZDogZnVuY3Rpb24oc291bmQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBzcHJpdGUgPSBzb3VuZC5fc3ByaXRlO1xuXG4gICAgICAvLyBJZiB3ZSBhcmUgdXNpbmcgSUUgYW5kIHRoZXJlIHdhcyBuZXR3b3JrIGxhdGVuY3kgd2UgbWF5IGJlIGNsaXBwaW5nXG4gICAgICAvLyBhdWRpbyBiZWZvcmUgaXQgY29tcGxldGVzIHBsYXlpbmcuIExldHMgY2hlY2sgdGhlIG5vZGUgdG8gbWFrZSBzdXJlIGl0XG4gICAgICAvLyBiZWxpZXZlcyBpdCBoYXMgY29tcGxldGVkLCBiZWZvcmUgZW5kaW5nIHRoZSBwbGF5YmFjay5cbiAgICAgIGlmICghc2VsZi5fd2ViQXVkaW8gJiYgc291bmQuX25vZGUgJiYgIXNvdW5kLl9ub2RlLnBhdXNlZCAmJiAhc291bmQuX25vZGUuZW5kZWQgJiYgc291bmQuX25vZGUuY3VycmVudFRpbWUgPCBzb3VuZC5fc3RvcCkge1xuICAgICAgICBzZXRUaW1lb3V0KHNlbGYuX2VuZGVkLmJpbmQoc2VsZiwgc291bmQpLCAxMDApO1xuICAgICAgICByZXR1cm4gc2VsZjtcbiAgICAgIH1cblxuICAgICAgLy8gU2hvdWxkIHRoaXMgc291bmQgbG9vcD9cbiAgICAgIHZhciBsb29wID0gISEoc291bmQuX2xvb3AgfHwgc2VsZi5fc3ByaXRlW3Nwcml0ZV1bMl0pO1xuXG4gICAgICAvLyBGaXJlIHRoZSBlbmRlZCBldmVudC5cbiAgICAgIHNlbGYuX2VtaXQoJ2VuZCcsIHNvdW5kLl9pZCk7XG5cbiAgICAgIC8vIFJlc3RhcnQgdGhlIHBsYXliYWNrIGZvciBIVE1MNSBBdWRpbyBsb29wLlxuICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiBsb29wKSB7XG4gICAgICAgIHNlbGYuc3RvcChzb3VuZC5faWQsIHRydWUpLnBsYXkoc291bmQuX2lkKTtcbiAgICAgIH1cblxuICAgICAgLy8gUmVzdGFydCB0aGlzIHRpbWVyIGlmIG9uIGEgV2ViIEF1ZGlvIGxvb3AuXG4gICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgbG9vcCkge1xuICAgICAgICBzZWxmLl9lbWl0KCdwbGF5Jywgc291bmQuX2lkKTtcbiAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgc291bmQuX3BsYXlTdGFydCA9IEhvd2xlci5jdHguY3VycmVudFRpbWU7XG5cbiAgICAgICAgdmFyIHRpbWVvdXQgPSAoKHNvdW5kLl9zdG9wIC0gc291bmQuX3N0YXJ0KSAqIDEwMDApIC8gTWF0aC5hYnMoc291bmQuX3JhdGUpO1xuICAgICAgICBzZWxmLl9lbmRUaW1lcnNbc291bmQuX2lkXSA9IHNldFRpbWVvdXQoc2VsZi5fZW5kZWQuYmluZChzZWxmLCBzb3VuZCksIHRpbWVvdXQpO1xuICAgICAgfVxuXG4gICAgICAvLyBNYXJrIHRoZSBub2RlIGFzIHBhdXNlZC5cbiAgICAgIGlmIChzZWxmLl93ZWJBdWRpbyAmJiAhbG9vcCkge1xuICAgICAgICBzb3VuZC5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgc291bmQuX2VuZGVkID0gdHJ1ZTtcbiAgICAgICAgc291bmQuX3NlZWsgPSBzb3VuZC5fc3RhcnQgfHwgMDtcbiAgICAgICAgc291bmQuX3JhdGVTZWVrID0gMDtcbiAgICAgICAgc2VsZi5fY2xlYXJUaW1lcihzb3VuZC5faWQpO1xuXG4gICAgICAgIC8vIENsZWFuIHVwIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAgICBzZWxmLl9jbGVhbkJ1ZmZlcihzb3VuZC5fbm9kZSk7XG5cbiAgICAgICAgLy8gQXR0ZW1wdCB0byBhdXRvLXN1c3BlbmQgQXVkaW9Db250ZXh0IGlmIG5vIHNvdW5kcyBhcmUgc3RpbGwgcGxheWluZy5cbiAgICAgICAgSG93bGVyLl9hdXRvU3VzcGVuZCgpO1xuICAgICAgfVxuXG4gICAgICAvLyBXaGVuIHVzaW5nIGEgc3ByaXRlLCBlbmQgdGhlIHRyYWNrLlxuICAgICAgaWYgKCFzZWxmLl93ZWJBdWRpbyAmJiAhbG9vcCkge1xuICAgICAgICBzZWxmLnN0b3Aoc291bmQuX2lkLCB0cnVlKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIENsZWFyIHRoZSBlbmQgdGltZXIgZm9yIGEgc291bmQgcGxheWJhY2suXG4gICAgICogQHBhcmFtICB7TnVtYmVyfSBpZCBUaGUgc291bmQgSUQuXG4gICAgICogQHJldHVybiB7SG93bH1cbiAgICAgKi9cbiAgICBfY2xlYXJUaW1lcjogZnVuY3Rpb24oaWQpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgaWYgKHNlbGYuX2VuZFRpbWVyc1tpZF0pIHtcbiAgICAgICAgLy8gQ2xlYXIgdGhlIHRpbWVvdXQgb3IgcmVtb3ZlIHRoZSBlbmRlZCBsaXN0ZW5lci5cbiAgICAgICAgaWYgKHR5cGVvZiBzZWxmLl9lbmRUaW1lcnNbaWRdICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHNlbGYuX2VuZFRpbWVyc1tpZF0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHZhciBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChpZCk7XG4gICAgICAgICAgaWYgKHNvdW5kICYmIHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICBzb3VuZC5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZFRpbWVyc1tpZF0sIGZhbHNlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBkZWxldGUgc2VsZi5fZW5kVGltZXJzW2lkXTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIFJldHVybiB0aGUgc291bmQgaWRlbnRpZmllZCBieSB0aGlzIElELCBvciByZXR1cm4gbnVsbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIFNvdW5kIElEXG4gICAgICogQHJldHVybiB7T2JqZWN0fSAgICBTb3VuZCBvYmplY3Qgb3IgbnVsbC5cbiAgICAgKi9cbiAgICBfc291bmRCeUlkOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBMb29wIHRocm91Z2ggYWxsIHNvdW5kcyBhbmQgZmluZCB0aGUgb25lIHdpdGggdGhpcyBJRC5cbiAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKGlkID09PSBzZWxmLl9zb3VuZHNbaV0uX2lkKSB7XG4gICAgICAgICAgcmV0dXJuIHNlbGYuX3NvdW5kc1tpXTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUmV0dXJuIGFuIGluYWN0aXZlIHNvdW5kIGZyb20gdGhlIHBvb2wgb3IgY3JlYXRlIGEgbmV3IG9uZS5cbiAgICAgKiBAcmV0dXJuIHtTb3VuZH0gU291bmQgcGxheWJhY2sgb2JqZWN0LlxuICAgICAqL1xuICAgIF9pbmFjdGl2ZVNvdW5kOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgc2VsZi5fZHJhaW4oKTtcblxuICAgICAgLy8gRmluZCB0aGUgZmlyc3QgaW5hY3RpdmUgbm9kZSB0byByZWN5Y2xlLlxuICAgICAgZm9yICh2YXIgaT0wOyBpPHNlbGYuX3NvdW5kcy5sZW5ndGg7IGkrKykge1xuICAgICAgICBpZiAoc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgIHJldHVybiBzZWxmLl9zb3VuZHNbaV0ucmVzZXQoKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBJZiBubyBpbmFjdGl2ZSBub2RlIHdhcyBmb3VuZCwgY3JlYXRlIGEgbmV3IG9uZS5cbiAgICAgIHJldHVybiBuZXcgU291bmQoc2VsZik7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIERyYWluIGV4Y2VzcyBpbmFjdGl2ZSBzb3VuZHMgZnJvbSB0aGUgcG9vbC5cbiAgICAgKi9cbiAgICBfZHJhaW46IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIGxpbWl0ID0gc2VsZi5fcG9vbDtcbiAgICAgIHZhciBjbnQgPSAwO1xuICAgICAgdmFyIGkgPSAwO1xuXG4gICAgICAvLyBJZiB0aGVyZSBhcmUgbGVzcyBzb3VuZHMgdGhhbiB0aGUgbWF4IHBvb2wgc2l6ZSwgd2UgYXJlIGRvbmUuXG4gICAgICBpZiAoc2VsZi5fc291bmRzLmxlbmd0aCA8IGxpbWl0KSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gQ291bnQgdGhlIG51bWJlciBvZiBpbmFjdGl2ZSBzb3VuZHMuXG4gICAgICBmb3IgKGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgaWYgKHNlbGYuX3NvdW5kc1tpXS5fZW5kZWQpIHtcbiAgICAgICAgICBjbnQrKztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBSZW1vdmUgZXhjZXNzIGluYWN0aXZlIHNvdW5kcywgZ29pbmcgaW4gcmV2ZXJzZSBvcmRlci5cbiAgICAgIGZvciAoaT1zZWxmLl9zb3VuZHMubGVuZ3RoIC0gMTsgaT49MDsgaS0tKSB7XG4gICAgICAgIGlmIChjbnQgPD0gbGltaXQpIHtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoc2VsZi5fc291bmRzW2ldLl9lbmRlZCkge1xuICAgICAgICAgIC8vIERpc2Nvbm5lY3QgdGhlIGF1ZGlvIHNvdXJjZSB3aGVuIHVzaW5nIFdlYiBBdWRpby5cbiAgICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8gJiYgc2VsZi5fc291bmRzW2ldLl9ub2RlKSB7XG4gICAgICAgICAgICBzZWxmLl9zb3VuZHNbaV0uX25vZGUuZGlzY29ubmVjdCgwKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICAvLyBSZW1vdmUgc291bmRzIHVudGlsIHdlIGhhdmUgdGhlIHBvb2wgc2l6ZS5cbiAgICAgICAgICBzZWxmLl9zb3VuZHMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgIGNudC0tO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEdldCBhbGwgSUQncyBmcm9tIHRoZSBzb3VuZHMgcG9vbC5cbiAgICAgKiBAcGFyYW0gIHtOdW1iZXJ9IGlkIE9ubHkgcmV0dXJuIG9uZSBJRCBpZiBvbmUgaXMgcGFzc2VkLlxuICAgICAqIEByZXR1cm4ge0FycmF5fSAgICBBcnJheSBvZiBJRHMuXG4gICAgICovXG4gICAgX2dldFNvdW5kSWRzOiBmdW5jdGlvbihpZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgICB2YXIgaWRzID0gW107XG4gICAgICAgIGZvciAodmFyIGk9MDsgaTxzZWxmLl9zb3VuZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZHMucHVzaChzZWxmLl9zb3VuZHNbaV0uX2lkKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHJldHVybiBpZHM7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gW2lkXTtcbiAgICAgIH1cbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogTG9hZCB0aGUgc291bmQgYmFjayBpbnRvIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAqIEBwYXJhbSAge1NvdW5kfSBzb3VuZCBUaGUgc291bmQgb2JqZWN0IHRvIHdvcmsgd2l0aC5cbiAgICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgICAqL1xuICAgIF9yZWZyZXNoQnVmZmVyOiBmdW5jdGlvbihzb3VuZCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTZXR1cCB0aGUgYnVmZmVyIHNvdXJjZSBmb3IgcGxheWJhY2suXG4gICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UgPSBIb3dsZXIuY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmJ1ZmZlciA9IGNhY2hlW3NlbGYuX3NyY107XG5cbiAgICAgIC8vIENvbm5lY3QgdG8gdGhlIGNvcnJlY3Qgbm9kZS5cbiAgICAgIGlmIChzb3VuZC5fcGFubmVyKSB7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5jb25uZWN0KHNvdW5kLl9wYW5uZXIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmNvbm5lY3Qoc291bmQuX25vZGUpO1xuICAgICAgfVxuXG4gICAgICAvLyBTZXR1cCBsb29waW5nIGFuZCBwbGF5YmFjayByYXRlLlxuICAgICAgc291bmQuX25vZGUuYnVmZmVyU291cmNlLmxvb3AgPSBzb3VuZC5fbG9vcDtcbiAgICAgIGlmIChzb3VuZC5fbG9vcCkge1xuICAgICAgICBzb3VuZC5fbm9kZS5idWZmZXJTb3VyY2UubG9vcFN0YXJ0ID0gc291bmQuX3N0YXJ0IHx8IDA7XG4gICAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5sb29wRW5kID0gc291bmQuX3N0b3AgfHwgMDtcbiAgICAgIH1cbiAgICAgIHNvdW5kLl9ub2RlLmJ1ZmZlclNvdXJjZS5wbGF5YmFja1JhdGUuc2V0VmFsdWVBdFRpbWUoc291bmQuX3JhdGUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogUHJldmVudCBtZW1vcnkgbGVha3MgYnkgY2xlYW5pbmcgdXAgdGhlIGJ1ZmZlciBzb3VyY2UgYWZ0ZXIgcGxheWJhY2suXG4gICAgICogQHBhcmFtICB7T2JqZWN0fSBub2RlIFNvdW5kJ3MgYXVkaW8gbm9kZSBjb250YWluaW5nIHRoZSBidWZmZXIgc291cmNlLlxuICAgICAqIEByZXR1cm4ge0hvd2x9XG4gICAgICovXG4gICAgX2NsZWFuQnVmZmVyOiBmdW5jdGlvbihub2RlKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgaXNJT1MgPSBIb3dsZXIuX25hdmlnYXRvciAmJiBIb3dsZXIuX25hdmlnYXRvci52ZW5kb3IuaW5kZXhPZignQXBwbGUnKSA+PSAwO1xuXG4gICAgICBpZiAoIW5vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgIHJldHVybiBzZWxmO1xuICAgICAgfVxuXG4gICAgICBpZiAoSG93bGVyLl9zY3JhdGNoQnVmZmVyICYmIG5vZGUuYnVmZmVyU291cmNlKSB7XG4gICAgICAgIG5vZGUuYnVmZmVyU291cmNlLm9uZW5kZWQgPSBudWxsO1xuICAgICAgICBub2RlLmJ1ZmZlclNvdXJjZS5kaXNjb25uZWN0KDApO1xuICAgICAgICBpZiAoaXNJT1MpIHtcbiAgICAgICAgICB0cnkgeyBub2RlLmJ1ZmZlclNvdXJjZS5idWZmZXIgPSBIb3dsZXIuX3NjcmF0Y2hCdWZmZXI7IH0gY2F0Y2goZSkge31cbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgbm9kZS5idWZmZXJTb3VyY2UgPSBudWxsO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9LFxuXG4gICAgLyoqXG4gICAgICogU2V0IHRoZSBzb3VyY2UgdG8gYSAwLXNlY29uZCBzaWxlbmNlIHRvIHN0b3AgYW55IGRvd25sb2FkaW5nIChleGNlcHQgaW4gSUUpLlxuICAgICAqIEBwYXJhbSAge09iamVjdH0gbm9kZSBBdWRpbyBub2RlIHRvIGNsZWFyLlxuICAgICAqL1xuICAgIF9jbGVhclNvdW5kOiBmdW5jdGlvbihub2RlKSB7XG4gICAgICB2YXIgY2hlY2tJRSA9IC9NU0lFIHxUcmlkZW50XFwvLy50ZXN0KEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLnVzZXJBZ2VudCk7XG4gICAgICBpZiAoIWNoZWNrSUUpIHtcbiAgICAgICAgbm9kZS5zcmMgPSAnZGF0YTphdWRpby93YXY7YmFzZTY0LFVrbEdSaWdBQUFCWFFWWkZabTEwSUJJQUFBQUJBQUVBUkt3QUFJaFlBUUFDQUJBQUFBQmtZWFJoQWdBQUFBRUEnO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICAvKiogU2luZ2xlIFNvdW5kIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIFNldHVwIHRoZSBzb3VuZCBvYmplY3QsIHdoaWNoIGVhY2ggbm9kZSBhdHRhY2hlZCB0byBhIEhvd2wgZ3JvdXAgaXMgY29udGFpbmVkIGluLlxuICAgKiBAcGFyYW0ge09iamVjdH0gaG93bCBUaGUgSG93bCBwYXJlbnQgZ3JvdXAuXG4gICAqL1xuICB2YXIgU291bmQgPSBmdW5jdGlvbihob3dsKSB7XG4gICAgdGhpcy5fcGFyZW50ID0gaG93bDtcbiAgICB0aGlzLmluaXQoKTtcbiAgfTtcbiAgU291bmQucHJvdG90eXBlID0ge1xuICAgIC8qKlxuICAgICAqIEluaXRpYWxpemUgYSBuZXcgU291bmQgb2JqZWN0LlxuICAgICAqIEByZXR1cm4ge1NvdW5kfVxuICAgICAqL1xuICAgIGluaXQ6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gU2V0dXAgdGhlIGRlZmF1bHQgcGFyYW1ldGVycy5cbiAgICAgIHNlbGYuX211dGVkID0gcGFyZW50Ll9tdXRlZDtcbiAgICAgIHNlbGYuX2xvb3AgPSBwYXJlbnQuX2xvb3A7XG4gICAgICBzZWxmLl92b2x1bWUgPSBwYXJlbnQuX3ZvbHVtZTtcbiAgICAgIHNlbGYuX3JhdGUgPSBwYXJlbnQuX3JhdGU7XG4gICAgICBzZWxmLl9zZWVrID0gMDtcbiAgICAgIHNlbGYuX3BhdXNlZCA9IHRydWU7XG4gICAgICBzZWxmLl9lbmRlZCA9IHRydWU7XG4gICAgICBzZWxmLl9zcHJpdGUgPSAnX19kZWZhdWx0JztcblxuICAgICAgLy8gR2VuZXJhdGUgYSB1bmlxdWUgSUQgZm9yIHRoaXMgc291bmQuXG4gICAgICBzZWxmLl9pZCA9ICsrSG93bGVyLl9jb3VudGVyO1xuXG4gICAgICAvLyBBZGQgaXRzZWxmIHRvIHRoZSBwYXJlbnQncyBwb29sLlxuICAgICAgcGFyZW50Ll9zb3VuZHMucHVzaChzZWxmKTtcblxuICAgICAgLy8gQ3JlYXRlIHRoZSBuZXcgbm9kZS5cbiAgICAgIHNlbGYuY3JlYXRlKCk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBDcmVhdGUgYW5kIHNldHVwIGEgbmV3IHNvdW5kIG9iamVjdCwgd2hldGhlciBIVE1MNSBBdWRpbyBvciBXZWIgQXVkaW8uXG4gICAgICogQHJldHVybiB7U291bmR9XG4gICAgICovXG4gICAgY3JlYXRlOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG4gICAgICB2YXIgdm9sdW1lID0gKEhvd2xlci5fbXV0ZWQgfHwgc2VsZi5fbXV0ZWQgfHwgc2VsZi5fcGFyZW50Ll9tdXRlZCkgPyAwIDogc2VsZi5fdm9sdW1lO1xuXG4gICAgICBpZiAocGFyZW50Ll93ZWJBdWRpbykge1xuICAgICAgICAvLyBDcmVhdGUgdGhlIGdhaW4gbm9kZSBmb3IgY29udHJvbGxpbmcgdm9sdW1lICh0aGUgc291cmNlIHdpbGwgY29ubmVjdCB0byB0aGlzKS5cbiAgICAgICAgc2VsZi5fbm9kZSA9ICh0eXBlb2YgSG93bGVyLmN0eC5jcmVhdGVHYWluID09PSAndW5kZWZpbmVkJykgPyBIb3dsZXIuY3R4LmNyZWF0ZUdhaW5Ob2RlKCkgOiBIb3dsZXIuY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc2VsZi5fbm9kZS5nYWluLnNldFZhbHVlQXRUaW1lKHZvbHVtZSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNlbGYuX25vZGUucGF1c2VkID0gdHJ1ZTtcbiAgICAgICAgc2VsZi5fbm9kZS5jb25uZWN0KEhvd2xlci5tYXN0ZXJHYWluKTtcbiAgICAgIH0gZWxzZSBpZiAoIUhvd2xlci5ub0F1ZGlvKSB7XG4gICAgICAgIC8vIEdldCBhbiB1bmxvY2tlZCBBdWRpbyBvYmplY3QgZnJvbSB0aGUgcG9vbC5cbiAgICAgICAgc2VsZi5fbm9kZSA9IEhvd2xlci5fb2J0YWluSHRtbDVBdWRpbygpO1xuXG4gICAgICAgIC8vIExpc3RlbiBmb3IgZXJyb3JzIChodHRwOi8vZGV2LnczLm9yZy9odG1sNS9zcGVjLWF1dGhvci12aWV3L3NwZWMuaHRtbCNtZWRpYWVycm9yKS5cbiAgICAgICAgc2VsZi5fZXJyb3JGbiA9IHNlbGYuX2Vycm9yTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlcnJvcicsIHNlbGYuX2Vycm9yRm4sIGZhbHNlKTtcblxuICAgICAgICAvLyBMaXN0ZW4gZm9yICdjYW5wbGF5dGhyb3VnaCcgZXZlbnQgdG8gbGV0IHVzIGtub3cgdGhlIHNvdW5kIGlzIHJlYWR5LlxuICAgICAgICBzZWxmLl9sb2FkRm4gPSBzZWxmLl9sb2FkTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKEhvd2xlci5fY2FuUGxheUV2ZW50LCBzZWxmLl9sb2FkRm4sIGZhbHNlKTtcblxuICAgICAgICAvLyBMaXN0ZW4gZm9yIHRoZSAnZW5kZWQnIGV2ZW50IG9uIHRoZSBzb3VuZCB0byBhY2NvdW50IGZvciBlZGdlLWNhc2Ugd2hlcmVcbiAgICAgICAgLy8gYSBmaW5pdGUgc291bmQgaGFzIGEgZHVyYXRpb24gb2YgSW5maW5pdHkuXG4gICAgICAgIHNlbGYuX2VuZEZuID0gc2VsZi5fZW5kTGlzdGVuZXIuYmluZChzZWxmKTtcbiAgICAgICAgc2VsZi5fbm9kZS5hZGRFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZEZuLCBmYWxzZSk7XG5cbiAgICAgICAgLy8gU2V0dXAgdGhlIG5ldyBhdWRpbyBub2RlLlxuICAgICAgICBzZWxmLl9ub2RlLnNyYyA9IHBhcmVudC5fc3JjO1xuICAgICAgICBzZWxmLl9ub2RlLnByZWxvYWQgPSBwYXJlbnQuX3ByZWxvYWQgPT09IHRydWUgPyAnYXV0bycgOiBwYXJlbnQuX3ByZWxvYWQ7XG4gICAgICAgIHNlbGYuX25vZGUudm9sdW1lID0gdm9sdW1lICogSG93bGVyLnZvbHVtZSgpO1xuXG4gICAgICAgIC8vIEJlZ2luIGxvYWRpbmcgdGhlIHNvdXJjZS5cbiAgICAgICAgc2VsZi5fbm9kZS5sb2FkKCk7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBSZXNldCB0aGUgcGFyYW1ldGVycyBvZiB0aGlzIHNvdW5kIHRvIHRoZSBvcmlnaW5hbCBzdGF0ZSAoZm9yIHJlY3ljbGUpLlxuICAgICAqIEByZXR1cm4ge1NvdW5kfVxuICAgICAqL1xuICAgIHJlc2V0OiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFJlc2V0IGFsbCBvZiB0aGUgcGFyYW1ldGVycyBvZiB0aGlzIHNvdW5kLlxuICAgICAgc2VsZi5fbXV0ZWQgPSBwYXJlbnQuX211dGVkO1xuICAgICAgc2VsZi5fbG9vcCA9IHBhcmVudC5fbG9vcDtcbiAgICAgIHNlbGYuX3ZvbHVtZSA9IHBhcmVudC5fdm9sdW1lO1xuICAgICAgc2VsZi5fcmF0ZSA9IHBhcmVudC5fcmF0ZTtcbiAgICAgIHNlbGYuX3NlZWsgPSAwO1xuICAgICAgc2VsZi5fcmF0ZVNlZWsgPSAwO1xuICAgICAgc2VsZi5fcGF1c2VkID0gdHJ1ZTtcbiAgICAgIHNlbGYuX2VuZGVkID0gdHJ1ZTtcbiAgICAgIHNlbGYuX3Nwcml0ZSA9ICdfX2RlZmF1bHQnO1xuXG4gICAgICAvLyBHZW5lcmF0ZSBhIG5ldyBJRCBzbyB0aGF0IGl0IGlzbid0IGNvbmZ1c2VkIHdpdGggdGhlIHByZXZpb3VzIHNvdW5kLlxuICAgICAgc2VsZi5faWQgPSArK0hvd2xlci5fY291bnRlcjtcblxuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfSxcblxuICAgIC8qKlxuICAgICAqIEhUTUw1IEF1ZGlvIGVycm9yIGxpc3RlbmVyIGNhbGxiYWNrLlxuICAgICAqL1xuICAgIF9lcnJvckxpc3RlbmVyOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgICAgLy8gRmlyZSBhbiBlcnJvciBldmVudCBhbmQgcGFzcyBiYWNrIHRoZSBjb2RlLlxuICAgICAgc2VsZi5fcGFyZW50Ll9lbWl0KCdsb2FkZXJyb3InLCBzZWxmLl9pZCwgc2VsZi5fbm9kZS5lcnJvciA/IHNlbGYuX25vZGUuZXJyb3IuY29kZSA6IDApO1xuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIuXG4gICAgICBzZWxmLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2Vycm9yJywgc2VsZi5fZXJyb3JGbiwgZmFsc2UpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIVE1MNSBBdWRpbyBjYW5wbGF5dGhyb3VnaCBsaXN0ZW5lciBjYWxsYmFjay5cbiAgICAgKi9cbiAgICBfbG9hZExpc3RlbmVyOiBmdW5jdGlvbigpIHtcbiAgICAgIHZhciBzZWxmID0gdGhpcztcbiAgICAgIHZhciBwYXJlbnQgPSBzZWxmLl9wYXJlbnQ7XG5cbiAgICAgIC8vIFJvdW5kIHVwIHRoZSBkdXJhdGlvbiB0byBhY2NvdW50IGZvciB0aGUgbG93ZXIgcHJlY2lzaW9uIGluIEhUTUw1IEF1ZGlvLlxuICAgICAgcGFyZW50Ll9kdXJhdGlvbiA9IE1hdGguY2VpbChzZWxmLl9ub2RlLmR1cmF0aW9uICogMTApIC8gMTA7XG5cbiAgICAgIC8vIFNldHVwIGEgc3ByaXRlIGlmIG5vbmUgaXMgZGVmaW5lZC5cbiAgICAgIGlmIChPYmplY3Qua2V5cyhwYXJlbnQuX3Nwcml0ZSkubGVuZ3RoID09PSAwKSB7XG4gICAgICAgIHBhcmVudC5fc3ByaXRlID0ge19fZGVmYXVsdDogWzAsIHBhcmVudC5fZHVyYXRpb24gKiAxMDAwXX07XG4gICAgICB9XG5cbiAgICAgIGlmIChwYXJlbnQuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgICBwYXJlbnQuX3N0YXRlID0gJ2xvYWRlZCc7XG4gICAgICAgIHBhcmVudC5fZW1pdCgnbG9hZCcpO1xuICAgICAgICBwYXJlbnQuX2xvYWRRdWV1ZSgpO1xuICAgICAgfVxuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIuXG4gICAgICBzZWxmLl9ub2RlLnJlbW92ZUV2ZW50TGlzdGVuZXIoSG93bGVyLl9jYW5QbGF5RXZlbnQsIHNlbGYuX2xvYWRGbiwgZmFsc2UpO1xuICAgIH0sXG5cbiAgICAvKipcbiAgICAgKiBIVE1MNSBBdWRpbyBlbmRlZCBsaXN0ZW5lciBjYWxsYmFjay5cbiAgICAgKi9cbiAgICBfZW5kTGlzdGVuZXI6IGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gT25seSBoYW5kbGUgdGhlIGBlbmRlZGBgIGV2ZW50IGlmIHRoZSBkdXJhdGlvbiBpcyBJbmZpbml0eS5cbiAgICAgIGlmIChwYXJlbnQuX2R1cmF0aW9uID09PSBJbmZpbml0eSkge1xuICAgICAgICAvLyBVcGRhdGUgdGhlIHBhcmVudCBkdXJhdGlvbiB0byBtYXRjaCB0aGUgcmVhbCBhdWRpbyBkdXJhdGlvbi5cbiAgICAgICAgLy8gUm91bmQgdXAgdGhlIGR1cmF0aW9uIHRvIGFjY291bnQgZm9yIHRoZSBsb3dlciBwcmVjaXNpb24gaW4gSFRNTDUgQXVkaW8uXG4gICAgICAgIHBhcmVudC5fZHVyYXRpb24gPSBNYXRoLmNlaWwoc2VsZi5fbm9kZS5kdXJhdGlvbiAqIDEwKSAvIDEwO1xuXG4gICAgICAgIC8vIFVwZGF0ZSB0aGUgc3ByaXRlIHRoYXQgY29ycmVzcG9uZHMgdG8gdGhlIHJlYWwgZHVyYXRpb24uXG4gICAgICAgIGlmIChwYXJlbnQuX3Nwcml0ZS5fX2RlZmF1bHRbMV0gPT09IEluZmluaXR5KSB7XG4gICAgICAgICAgcGFyZW50Ll9zcHJpdGUuX19kZWZhdWx0WzFdID0gcGFyZW50Ll9kdXJhdGlvbiAqIDEwMDA7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBSdW4gdGhlIHJlZ3VsYXIgZW5kZWQgbWV0aG9kLlxuICAgICAgICBwYXJlbnQuX2VuZGVkKHNlbGYpO1xuICAgICAgfVxuXG4gICAgICAvLyBDbGVhciB0aGUgZXZlbnQgbGlzdGVuZXIgc2luY2UgdGhlIGR1cmF0aW9uIGlzIG5vdyBjb3JyZWN0LlxuICAgICAgc2VsZi5fbm9kZS5yZW1vdmVFdmVudExpc3RlbmVyKCdlbmRlZCcsIHNlbGYuX2VuZEZuLCBmYWxzZSk7XG4gICAgfVxuICB9O1xuXG4gIC8qKiBIZWxwZXIgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICB2YXIgY2FjaGUgPSB7fTtcblxuICAvKipcbiAgICogQnVmZmVyIGEgc291bmQgZnJvbSBVUkwsIERhdGEgVVJJIG9yIGNhY2hlIGFuZCBkZWNvZGUgdG8gYXVkaW8gc291cmNlIChXZWIgQXVkaW8gQVBJKS5cbiAgICogQHBhcmFtICB7SG93bH0gc2VsZlxuICAgKi9cbiAgdmFyIGxvYWRCdWZmZXIgPSBmdW5jdGlvbihzZWxmKSB7XG4gICAgdmFyIHVybCA9IHNlbGYuX3NyYztcblxuICAgIC8vIENoZWNrIGlmIHRoZSBidWZmZXIgaGFzIGFscmVhZHkgYmVlbiBjYWNoZWQgYW5kIHVzZSBpdCBpbnN0ZWFkLlxuICAgIGlmIChjYWNoZVt1cmxdKSB7XG4gICAgICAvLyBTZXQgdGhlIGR1cmF0aW9uIGZyb20gdGhlIGNhY2hlLlxuICAgICAgc2VsZi5fZHVyYXRpb24gPSBjYWNoZVt1cmxdLmR1cmF0aW9uO1xuXG4gICAgICAvLyBMb2FkIHRoZSBzb3VuZCBpbnRvIHRoaXMgSG93bC5cbiAgICAgIGxvYWRTb3VuZChzZWxmKTtcblxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICgvXmRhdGE6W147XSs7YmFzZTY0LC8udGVzdCh1cmwpKSB7XG4gICAgICAvLyBEZWNvZGUgdGhlIGJhc2U2NCBkYXRhIFVSSSB3aXRob3V0IFhIUiwgc2luY2Ugc29tZSBicm93c2VycyBkb24ndCBzdXBwb3J0IGl0LlxuICAgICAgdmFyIGRhdGEgPSBhdG9iKHVybC5zcGxpdCgnLCcpWzFdKTtcbiAgICAgIHZhciBkYXRhVmlldyA9IG5ldyBVaW50OEFycmF5KGRhdGEubGVuZ3RoKTtcbiAgICAgIGZvciAodmFyIGk9MDsgaTxkYXRhLmxlbmd0aDsgKytpKSB7XG4gICAgICAgIGRhdGFWaWV3W2ldID0gZGF0YS5jaGFyQ29kZUF0KGkpO1xuICAgICAgfVxuXG4gICAgICBkZWNvZGVBdWRpb0RhdGEoZGF0YVZpZXcuYnVmZmVyLCBzZWxmKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTG9hZCB0aGUgYnVmZmVyIGZyb20gdGhlIFVSTC5cbiAgICAgIHZhciB4aHIgPSBuZXcgWE1MSHR0cFJlcXVlc3QoKTtcbiAgICAgIHhoci5vcGVuKHNlbGYuX3hoci5tZXRob2QsIHVybCwgdHJ1ZSk7XG4gICAgICB4aHIud2l0aENyZWRlbnRpYWxzID0gc2VsZi5feGhyLndpdGhDcmVkZW50aWFscztcbiAgICAgIHhoci5yZXNwb25zZVR5cGUgPSAnYXJyYXlidWZmZXInO1xuXG4gICAgICAvLyBBcHBseSBhbnkgY3VzdG9tIGhlYWRlcnMgdG8gdGhlIHJlcXVlc3QuXG4gICAgICBpZiAoc2VsZi5feGhyLmhlYWRlcnMpIHtcbiAgICAgICAgT2JqZWN0LmtleXMoc2VsZi5feGhyLmhlYWRlcnMpLmZvckVhY2goZnVuY3Rpb24oa2V5KSB7XG4gICAgICAgICAgeGhyLnNldFJlcXVlc3RIZWFkZXIoa2V5LCBzZWxmLl94aHIuaGVhZGVyc1trZXldKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIHhoci5vbmxvYWQgPSBmdW5jdGlvbigpIHtcbiAgICAgICAgLy8gTWFrZSBzdXJlIHdlIGdldCBhIHN1Y2Nlc3NmdWwgcmVzcG9uc2UgYmFjay5cbiAgICAgICAgdmFyIGNvZGUgPSAoeGhyLnN0YXR1cyArICcnKVswXTtcbiAgICAgICAgaWYgKGNvZGUgIT09ICcwJyAmJiBjb2RlICE9PSAnMicgJiYgY29kZSAhPT0gJzMnKSB7XG4gICAgICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ0ZhaWxlZCBsb2FkaW5nIGF1ZGlvIGZpbGUgd2l0aCBzdGF0dXM6ICcgKyB4aHIuc3RhdHVzICsgJy4nKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cblxuICAgICAgICBkZWNvZGVBdWRpb0RhdGEoeGhyLnJlc3BvbnNlLCBzZWxmKTtcbiAgICAgIH07XG4gICAgICB4aHIub25lcnJvciA9IGZ1bmN0aW9uKCkge1xuICAgICAgICAvLyBJZiB0aGVyZSBpcyBhbiBlcnJvciwgc3dpdGNoIHRvIEhUTUw1IEF1ZGlvLlxuICAgICAgICBpZiAoc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgICAgICBzZWxmLl9odG1sNSA9IHRydWU7XG4gICAgICAgICAgc2VsZi5fd2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgICAgICBzZWxmLl9zb3VuZHMgPSBbXTtcbiAgICAgICAgICBkZWxldGUgY2FjaGVbdXJsXTtcbiAgICAgICAgICBzZWxmLmxvYWQoKTtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNhZmVYaHJTZW5kKHhocik7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBTZW5kIHRoZSBYSFIgcmVxdWVzdCB3cmFwcGVkIGluIGEgdHJ5L2NhdGNoLlxuICAgKiBAcGFyYW0gIHtPYmplY3R9IHhociBYSFIgdG8gc2VuZC5cbiAgICovXG4gIHZhciBzYWZlWGhyU2VuZCA9IGZ1bmN0aW9uKHhocikge1xuICAgIHRyeSB7XG4gICAgICB4aHIuc2VuZCgpO1xuICAgIH0gY2F0Y2ggKGUpIHtcbiAgICAgIHhoci5vbmVycm9yKCk7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBEZWNvZGUgYXVkaW8gZGF0YSBmcm9tIGFuIGFycmF5IGJ1ZmZlci5cbiAgICogQHBhcmFtICB7QXJyYXlCdWZmZXJ9IGFycmF5YnVmZmVyIFRoZSBhdWRpbyBkYXRhLlxuICAgKiBAcGFyYW0gIHtIb3dsfSAgICAgICAgc2VsZlxuICAgKi9cbiAgdmFyIGRlY29kZUF1ZGlvRGF0YSA9IGZ1bmN0aW9uKGFycmF5YnVmZmVyLCBzZWxmKSB7XG4gICAgLy8gRmlyZSBhIGxvYWQgZXJyb3IgaWYgc29tZXRoaW5nIGJyb2tlLlxuICAgIHZhciBlcnJvciA9IGZ1bmN0aW9uKCkge1xuICAgICAgc2VsZi5fZW1pdCgnbG9hZGVycm9yJywgbnVsbCwgJ0RlY29kaW5nIGF1ZGlvIGRhdGEgZmFpbGVkLicpO1xuICAgIH07XG5cbiAgICAvLyBMb2FkIHRoZSBzb3VuZCBvbiBzdWNjZXNzLlxuICAgIHZhciBzdWNjZXNzID0gZnVuY3Rpb24oYnVmZmVyKSB7XG4gICAgICBpZiAoYnVmZmVyICYmIHNlbGYuX3NvdW5kcy5sZW5ndGggPiAwKSB7XG4gICAgICAgIGNhY2hlW3NlbGYuX3NyY10gPSBidWZmZXI7XG4gICAgICAgIGxvYWRTb3VuZChzZWxmLCBidWZmZXIpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZXJyb3IoKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgLy8gRGVjb2RlIHRoZSBidWZmZXIgaW50byBhbiBhdWRpbyBzb3VyY2UuXG4gICAgaWYgKHR5cGVvZiBQcm9taXNlICE9PSAndW5kZWZpbmVkJyAmJiBIb3dsZXIuY3R4LmRlY29kZUF1ZGlvRGF0YS5sZW5ndGggPT09IDEpIHtcbiAgICAgIEhvd2xlci5jdHguZGVjb2RlQXVkaW9EYXRhKGFycmF5YnVmZmVyKS50aGVuKHN1Y2Nlc3MpLmNhdGNoKGVycm9yKTtcbiAgICB9IGVsc2Uge1xuICAgICAgSG93bGVyLmN0eC5kZWNvZGVBdWRpb0RhdGEoYXJyYXlidWZmZXIsIHN1Y2Nlc3MsIGVycm9yKTtcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogU291bmQgaXMgbm93IGxvYWRlZCwgc28gZmluaXNoIHNldHRpbmcgZXZlcnl0aGluZyB1cCBhbmQgZmlyZSB0aGUgbG9hZGVkIGV2ZW50LlxuICAgKiBAcGFyYW0gIHtIb3dsfSBzZWxmXG4gICAqIEBwYXJhbSAge09iamVjdH0gYnVmZmVyIFRoZSBkZWNvZGVkIGJ1ZmZlciBzb3VuZCBzb3VyY2UuXG4gICAqL1xuICB2YXIgbG9hZFNvdW5kID0gZnVuY3Rpb24oc2VsZiwgYnVmZmVyKSB7XG4gICAgLy8gU2V0IHRoZSBkdXJhdGlvbi5cbiAgICBpZiAoYnVmZmVyICYmICFzZWxmLl9kdXJhdGlvbikge1xuICAgICAgc2VsZi5fZHVyYXRpb24gPSBidWZmZXIuZHVyYXRpb247XG4gICAgfVxuXG4gICAgLy8gU2V0dXAgYSBzcHJpdGUgaWYgbm9uZSBpcyBkZWZpbmVkLlxuICAgIGlmIChPYmplY3Qua2V5cyhzZWxmLl9zcHJpdGUpLmxlbmd0aCA9PT0gMCkge1xuICAgICAgc2VsZi5fc3ByaXRlID0ge19fZGVmYXVsdDogWzAsIHNlbGYuX2R1cmF0aW9uICogMTAwMF19O1xuICAgIH1cblxuICAgIC8vIEZpcmUgdGhlIGxvYWRlZCBldmVudC5cbiAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICBzZWxmLl9zdGF0ZSA9ICdsb2FkZWQnO1xuICAgICAgc2VsZi5fZW1pdCgnbG9hZCcpO1xuICAgICAgc2VsZi5fbG9hZFF1ZXVlKCk7XG4gICAgfVxuICB9O1xuXG4gIC8qKlxuICAgKiBTZXR1cCB0aGUgYXVkaW8gY29udGV4dCB3aGVuIGF2YWlsYWJsZSwgb3Igc3dpdGNoIHRvIEhUTUw1IEF1ZGlvIG1vZGUuXG4gICAqL1xuICB2YXIgc2V0dXBBdWRpb0NvbnRleHQgPSBmdW5jdGlvbigpIHtcbiAgICAvLyBJZiB3ZSBoYXZlIGFscmVhZHkgZGV0ZWN0ZWQgdGhhdCBXZWIgQXVkaW8gaXNuJ3Qgc3VwcG9ydGVkLCBkb24ndCBydW4gdGhpcyBzdGVwIGFnYWluLlxuICAgIGlmICghSG93bGVyLnVzaW5nV2ViQXVkaW8pIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBpZiB3ZSBhcmUgdXNpbmcgV2ViIEF1ZGlvIGFuZCBzZXR1cCB0aGUgQXVkaW9Db250ZXh0IGlmIHdlIGFyZS5cbiAgICB0cnkge1xuICAgICAgaWYgKHR5cGVvZiBBdWRpb0NvbnRleHQgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIEhvd2xlci5jdHggPSBuZXcgQXVkaW9Db250ZXh0KCk7XG4gICAgICB9IGVsc2UgaWYgKHR5cGVvZiB3ZWJraXRBdWRpb0NvbnRleHQgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIEhvd2xlci5jdHggPSBuZXcgd2Via2l0QXVkaW9Db250ZXh0KCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBIb3dsZXIudXNpbmdXZWJBdWRpbyA9IGZhbHNlO1xuICAgICAgfVxuICAgIH0gY2F0Y2goZSkge1xuICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgYXVkaW8gY29udGV4dCBjcmVhdGlvbiBzdGlsbCBmYWlsZWQsIHNldCB1c2luZyB3ZWIgYXVkaW8gdG8gZmFsc2UuXG4gICAgaWYgKCFIb3dsZXIuY3R4KSB7XG4gICAgICBIb3dsZXIudXNpbmdXZWJBdWRpbyA9IGZhbHNlO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIGEgd2VidmlldyBpcyBiZWluZyB1c2VkIG9uIGlPUzggb3IgZWFybGllciAocmF0aGVyIHRoYW4gdGhlIGJyb3dzZXIpLlxuICAgIC8vIElmIGl0IGlzLCBkaXNhYmxlIFdlYiBBdWRpbyBhcyBpdCBjYXVzZXMgY3Jhc2hpbmcuXG4gICAgdmFyIGlPUyA9ICgvaVAoaG9uZXxvZHxhZCkvLnRlc3QoSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IucGxhdGZvcm0pKTtcbiAgICB2YXIgYXBwVmVyc2lvbiA9IEhvd2xlci5fbmF2aWdhdG9yICYmIEhvd2xlci5fbmF2aWdhdG9yLmFwcFZlcnNpb24ubWF0Y2goL09TIChcXGQrKV8oXFxkKylfPyhcXGQrKT8vKTtcbiAgICB2YXIgdmVyc2lvbiA9IGFwcFZlcnNpb24gPyBwYXJzZUludChhcHBWZXJzaW9uWzFdLCAxMCkgOiBudWxsO1xuICAgIGlmIChpT1MgJiYgdmVyc2lvbiAmJiB2ZXJzaW9uIDwgOSkge1xuICAgICAgdmFyIHNhZmFyaSA9IC9zYWZhcmkvLnRlc3QoSG93bGVyLl9uYXZpZ2F0b3IgJiYgSG93bGVyLl9uYXZpZ2F0b3IudXNlckFnZW50LnRvTG93ZXJDYXNlKCkpO1xuICAgICAgaWYgKEhvd2xlci5fbmF2aWdhdG9yICYmICFzYWZhcmkpIHtcbiAgICAgICAgSG93bGVyLnVzaW5nV2ViQXVkaW8gPSBmYWxzZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDcmVhdGUgYW5kIGV4cG9zZSB0aGUgbWFzdGVyIEdhaW5Ob2RlIHdoZW4gdXNpbmcgV2ViIEF1ZGlvICh1c2VmdWwgZm9yIHBsdWdpbnMgb3IgYWR2YW5jZWQgdXNhZ2UpLlxuICAgIGlmIChIb3dsZXIudXNpbmdXZWJBdWRpbykge1xuICAgICAgSG93bGVyLm1hc3RlckdhaW4gPSAodHlwZW9mIEhvd2xlci5jdHguY3JlYXRlR2FpbiA9PT0gJ3VuZGVmaW5lZCcpID8gSG93bGVyLmN0eC5jcmVhdGVHYWluTm9kZSgpIDogSG93bGVyLmN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBIb3dsZXIubWFzdGVyR2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lKEhvd2xlci5fbXV0ZWQgPyAwIDogSG93bGVyLl92b2x1bWUsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgSG93bGVyLm1hc3RlckdhaW4uY29ubmVjdChIb3dsZXIuY3R4LmRlc3RpbmF0aW9uKTtcbiAgICB9XG5cbiAgICAvLyBSZS1ydW4gdGhlIHNldHVwIG9uIEhvd2xlci5cbiAgICBIb3dsZXIuX3NldHVwKCk7XG4gIH07XG5cbiAgLy8gQWRkIHN1cHBvcnQgZm9yIEFNRCAoQXN5bmNocm9ub3VzIE1vZHVsZSBEZWZpbml0aW9uKSBsaWJyYXJpZXMgc3VjaCBhcyByZXF1aXJlLmpzLlxuICBpZiAodHlwZW9mIGRlZmluZSA9PT0gJ2Z1bmN0aW9uJyAmJiBkZWZpbmUuYW1kKSB7XG4gICAgZGVmaW5lKFtdLCBmdW5jdGlvbigpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIEhvd2xlcjogSG93bGVyLFxuICAgICAgICBIb3dsOiBIb3dsXG4gICAgICB9O1xuICAgIH0pO1xuICB9XG5cbiAgLy8gQWRkIHN1cHBvcnQgZm9yIENvbW1vbkpTIGxpYnJhcmllcyBzdWNoIGFzIGJyb3dzZXJpZnkuXG4gIGlmICh0eXBlb2YgZXhwb3J0cyAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICBleHBvcnRzLkhvd2xlciA9IEhvd2xlcjtcbiAgICBleHBvcnRzLkhvd2wgPSBIb3dsO1xuICB9XG5cbiAgLy8gQWRkIHRvIGdsb2JhbCBpbiBOb2RlLmpzIChmb3IgdGVzdGluZywgZXRjKS5cbiAgaWYgKHR5cGVvZiBnbG9iYWwgIT09ICd1bmRlZmluZWQnKSB7XG4gICAgZ2xvYmFsLkhvd2xlckdsb2JhbCA9IEhvd2xlckdsb2JhbDtcbiAgICBnbG9iYWwuSG93bGVyID0gSG93bGVyO1xuICAgIGdsb2JhbC5Ib3dsID0gSG93bDtcbiAgICBnbG9iYWwuU291bmQgPSBTb3VuZDtcbiAgfSBlbHNlIGlmICh0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJykgeyAgLy8gRGVmaW5lIGdsb2JhbGx5IGluIGNhc2UgQU1EIGlzIG5vdCBhdmFpbGFibGUgb3IgdW51c2VkLlxuICAgIHdpbmRvdy5Ib3dsZXJHbG9iYWwgPSBIb3dsZXJHbG9iYWw7XG4gICAgd2luZG93Lkhvd2xlciA9IEhvd2xlcjtcbiAgICB3aW5kb3cuSG93bCA9IEhvd2w7XG4gICAgd2luZG93LlNvdW5kID0gU291bmQ7XG4gIH1cbn0pKCk7XG5cblxuLyohXG4gKiAgU3BhdGlhbCBQbHVnaW4gLSBBZGRzIHN1cHBvcnQgZm9yIHN0ZXJlbyBhbmQgM0QgYXVkaW8gd2hlcmUgV2ViIEF1ZGlvIGlzIHN1cHBvcnRlZC5cbiAqICBcbiAqICBob3dsZXIuanMgdjIuMi40XG4gKiAgaG93bGVyanMuY29tXG4gKlxuICogIChjKSAyMDEzLTIwMjAsIEphbWVzIFNpbXBzb24gb2YgR29sZEZpcmUgU3R1ZGlvc1xuICogIGdvbGRmaXJlc3R1ZGlvcy5jb21cbiAqXG4gKiAgTUlUIExpY2Vuc2VcbiAqL1xuXG4oZnVuY3Rpb24oKSB7XG5cbiAgJ3VzZSBzdHJpY3QnO1xuXG4gIC8vIFNldHVwIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgSG93bGVyR2xvYmFsLnByb3RvdHlwZS5fcG9zID0gWzAsIDAsIDBdO1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLl9vcmllbnRhdGlvbiA9IFswLCAwLCAtMSwgMCwgMSwgMF07XG5cbiAgLyoqIEdsb2JhbCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBIZWxwZXIgbWV0aG9kIHRvIHVwZGF0ZSB0aGUgc3RlcmVvIHBhbm5pbmcgcG9zaXRpb24gb2YgYWxsIGN1cnJlbnQgSG93bHMuXG4gICAqIEZ1dHVyZSBIb3dscyB3aWxsIG5vdCB1c2UgdGhpcyB2YWx1ZSB1bmxlc3MgZXhwbGljaXRseSBzZXQuXG4gICAqIEBwYXJhbSAge051bWJlcn0gcGFuIEEgdmFsdWUgb2YgLTEuMCBpcyBhbGwgdGhlIHdheSBsZWZ0IGFuZCAxLjAgaXMgYWxsIHRoZSB3YXkgcmlnaHQuXG4gICAqIEByZXR1cm4ge0hvd2xlci9OdW1iZXJ9ICAgICBTZWxmIG9yIGN1cnJlbnQgc3RlcmVvIHBhbm5pbmcgdmFsdWUuXG4gICAqL1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLnN0ZXJlbyA9IGZ1bmN0aW9uKHBhbikge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5jdHggfHwgIXNlbGYuY3R4Lmxpc3RlbmVyKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBMb29wIHRocm91Z2ggYWxsIEhvd2xzIGFuZCB1cGRhdGUgdGhlaXIgc3RlcmVvIHBhbm5pbmcuXG4gICAgZm9yICh2YXIgaT1zZWxmLl9ob3dscy5sZW5ndGgtMTsgaT49MDsgaS0tKSB7XG4gICAgICBzZWxmLl9ob3dsc1tpXS5zdGVyZW8ocGFuKTtcbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgcG9zaXRpb24gb2YgdGhlIGxpc3RlbmVyIGluIDNEIGNhcnRlc2lhbiBzcGFjZS4gU291bmRzIHVzaW5nXG4gICAqIDNEIHBvc2l0aW9uIHdpbGwgYmUgcmVsYXRpdmUgdG8gdGhlIGxpc3RlbmVyJ3MgcG9zaXRpb24uXG4gICAqIEBwYXJhbSAge051bWJlcn0geCBUaGUgeC1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSBUaGUgeS1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geiBUaGUgei1wb3NpdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEByZXR1cm4ge0hvd2xlci9BcnJheX0gICBTZWxmIG9yIGN1cnJlbnQgbGlzdGVuZXIgcG9zaXRpb24uXG4gICAqL1xuICBIb3dsZXJHbG9iYWwucHJvdG90eXBlLnBvcyA9IGZ1bmN0aW9uKHgsIHksIHopIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuY3R4IHx8ICFzZWxmLmN0eC5saXN0ZW5lcikge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gU2V0IHRoZSBkZWZhdWx0cyBmb3Igb3B0aW9uYWwgJ3knICYgJ3onLlxuICAgIHkgPSAodHlwZW9mIHkgIT09ICdudW1iZXInKSA/IHNlbGYuX3Bvc1sxXSA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gc2VsZi5fcG9zWzJdIDogejtcblxuICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgIHNlbGYuX3BvcyA9IFt4LCB5LCB6XTtcblxuICAgICAgaWYgKHR5cGVvZiBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnBvc2l0aW9uWC5zZXRUYXJnZXRBdFRpbWUoc2VsZi5fcG9zWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5wb3NpdGlvblkuc2V0VGFyZ2V0QXRUaW1lKHNlbGYuX3Bvc1sxXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIucG9zaXRpb25aLnNldFRhcmdldEF0VGltZShzZWxmLl9wb3NbMl0sIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5zZXRQb3NpdGlvbihzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgcmV0dXJuIHNlbGYuX3BvcztcbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgZGlyZWN0aW9uIHRoZSBsaXN0ZW5lciBpcyBwb2ludGluZyBpbiB0aGUgM0QgY2FydGVzaWFuIHNwYWNlLlxuICAgKiBBIGZyb250IGFuZCB1cCB2ZWN0b3IgbXVzdCBiZSBwcm92aWRlZC4gVGhlIGZyb250IGlzIHRoZSBkaXJlY3Rpb24gdGhlXG4gICAqIGZhY2Ugb2YgdGhlIGxpc3RlbmVyIGlzIHBvaW50aW5nLCBhbmQgdXAgaXMgdGhlIGRpcmVjdGlvbiB0aGUgdG9wIG9mIHRoZVxuICAgKiBsaXN0ZW5lciBpcyBwb2ludGluZy4gVGh1cywgdGhlc2UgdmFsdWVzIGFyZSBleHBlY3RlZCB0byBiZSBhdCByaWdodCBhbmdsZXNcbiAgICogZnJvbSBlYWNoIG90aGVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHggICBUaGUgeC1vcmllbnRhdGlvbiBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geSAgIFRoZSB5LW9yaWVudGF0aW9uIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB6ICAgVGhlIHotb3JpZW50YXRpb24gb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHhVcCBUaGUgeC1vcmllbnRhdGlvbiBvZiB0aGUgdG9wIG9mIHRoZSBsaXN0ZW5lci5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5VXAgVGhlIHktb3JpZW50YXRpb24gb2YgdGhlIHRvcCBvZiB0aGUgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0gelVwIFRoZSB6LW9yaWVudGF0aW9uIG9mIHRoZSB0b3Agb2YgdGhlIGxpc3RlbmVyLlxuICAgKiBAcmV0dXJuIHtIb3dsZXIvQXJyYXl9ICAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgb3JpZW50YXRpb24gdmVjdG9ycy5cbiAgICovXG4gIEhvd2xlckdsb2JhbC5wcm90b3R5cGUub3JpZW50YXRpb24gPSBmdW5jdGlvbih4LCB5LCB6LCB4VXAsIHlVcCwgelVwKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLmN0eCB8fCAhc2VsZi5jdHgubGlzdGVuZXIpIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIFNldCB0aGUgZGVmYXVsdHMgZm9yIG9wdGlvbmFsICd5JyAmICd6Jy5cbiAgICB2YXIgb3IgPSBzZWxmLl9vcmllbnRhdGlvbjtcbiAgICB5ID0gKHR5cGVvZiB5ICE9PSAnbnVtYmVyJykgPyBvclsxXSA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gb3JbMl0gOiB6O1xuICAgIHhVcCA9ICh0eXBlb2YgeFVwICE9PSAnbnVtYmVyJykgPyBvclszXSA6IHhVcDtcbiAgICB5VXAgPSAodHlwZW9mIHlVcCAhPT0gJ251bWJlcicpID8gb3JbNF0gOiB5VXA7XG4gICAgelVwID0gKHR5cGVvZiB6VXAgIT09ICdudW1iZXInKSA/IG9yWzVdIDogelVwO1xuXG4gICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBbeCwgeSwgeiwgeFVwLCB5VXAsIHpVcF07XG5cbiAgICAgIGlmICh0eXBlb2Ygc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLmZvcndhcmRYLnNldFRhcmdldEF0VGltZSh4LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5mb3J3YXJkWS5zZXRUYXJnZXRBdFRpbWUoeSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIuZm9yd2FyZFouc2V0VGFyZ2V0QXRUaW1lKHosIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICAgIHNlbGYuY3R4Lmxpc3RlbmVyLnVwWC5zZXRUYXJnZXRBdFRpbWUoeFVwLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lLCAwLjEpO1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci51cFkuc2V0VGFyZ2V0QXRUaW1lKHlVcCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSwgMC4xKTtcbiAgICAgICAgc2VsZi5jdHgubGlzdGVuZXIudXBaLnNldFRhcmdldEF0VGltZSh6VXAsIEhvd2xlci5jdHguY3VycmVudFRpbWUsIDAuMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzZWxmLmN0eC5saXN0ZW5lci5zZXRPcmllbnRhdGlvbih4LCB5LCB6LCB4VXAsIHlVcCwgelVwKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgcmV0dXJuIG9yO1xuICAgIH1cblxuICAgIHJldHVybiBzZWxmO1xuICB9O1xuXG4gIC8qKiBHcm91cCBNZXRob2RzICoqL1xuICAvKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqL1xuXG4gIC8qKlxuICAgKiBBZGQgbmV3IHByb3BlcnRpZXMgdG8gdGhlIGNvcmUgaW5pdC5cbiAgICogQHBhcmFtICB7RnVuY3Rpb259IF9zdXBlciBDb3JlIGluaXQgbWV0aG9kLlxuICAgKiBAcmV0dXJuIHtIb3dsfVxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUuaW5pdCA9IChmdW5jdGlvbihfc3VwZXIpIHtcbiAgICByZXR1cm4gZnVuY3Rpb24obykge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgICAvLyBTZXR1cCB1c2VyLWRlZmluZWQgZGVmYXVsdCBwcm9wZXJ0aWVzLlxuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBvLm9yaWVudGF0aW9uIHx8IFsxLCAwLCAwXTtcbiAgICAgIHNlbGYuX3N0ZXJlbyA9IG8uc3RlcmVvIHx8IG51bGw7XG4gICAgICBzZWxmLl9wb3MgPSBvLnBvcyB8fCBudWxsO1xuICAgICAgc2VsZi5fcGFubmVyQXR0ciA9IHtcbiAgICAgICAgY29uZUlubmVyQW5nbGU6IHR5cGVvZiBvLmNvbmVJbm5lckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZUlubmVyQW5nbGUgOiAzNjAsXG4gICAgICAgIGNvbmVPdXRlckFuZ2xlOiB0eXBlb2Ygby5jb25lT3V0ZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVPdXRlckFuZ2xlIDogMzYwLFxuICAgICAgICBjb25lT3V0ZXJHYWluOiB0eXBlb2Ygby5jb25lT3V0ZXJHYWluICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyR2FpbiA6IDAsXG4gICAgICAgIGRpc3RhbmNlTW9kZWw6IHR5cGVvZiBvLmRpc3RhbmNlTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5kaXN0YW5jZU1vZGVsIDogJ2ludmVyc2UnLFxuICAgICAgICBtYXhEaXN0YW5jZTogdHlwZW9mIG8ubWF4RGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5tYXhEaXN0YW5jZSA6IDEwMDAwLFxuICAgICAgICBwYW5uaW5nTW9kZWw6IHR5cGVvZiBvLnBhbm5pbmdNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5pbmdNb2RlbCA6ICdIUlRGJyxcbiAgICAgICAgcmVmRGlzdGFuY2U6IHR5cGVvZiBvLnJlZkRpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucmVmRGlzdGFuY2UgOiAxLFxuICAgICAgICByb2xsb2ZmRmFjdG9yOiB0eXBlb2Ygby5yb2xsb2ZmRmFjdG9yICE9PSAndW5kZWZpbmVkJyA/IG8ucm9sbG9mZkZhY3RvciA6IDFcbiAgICAgIH07XG5cbiAgICAgIC8vIFNldHVwIGV2ZW50IGxpc3RlbmVycy5cbiAgICAgIHNlbGYuX29uc3RlcmVvID0gby5vbnN0ZXJlbyA/IFt7Zm46IG8ub25zdGVyZW99XSA6IFtdO1xuICAgICAgc2VsZi5fb25wb3MgPSBvLm9ucG9zID8gW3tmbjogby5vbnBvc31dIDogW107XG4gICAgICBzZWxmLl9vbm9yaWVudGF0aW9uID0gby5vbm9yaWVudGF0aW9uID8gW3tmbjogby5vbm9yaWVudGF0aW9ufV0gOiBbXTtcblxuICAgICAgLy8gQ29tcGxldGUgaW5pdGlsaXphdGlvbiB3aXRoIGhvd2xlci5qcyBjb3JlJ3MgaW5pdCBmdW5jdGlvbi5cbiAgICAgIHJldHVybiBfc3VwZXIuY2FsbCh0aGlzLCBvKTtcbiAgICB9O1xuICB9KShIb3dsLnByb3RvdHlwZS5pbml0KTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgc3RlcmVvIHBhbm5pbmcgb2YgdGhlIGF1ZGlvIHNvdXJjZSBmb3IgdGhpcyBzb3VuZCBvciBhbGwgaW4gdGhlIGdyb3VwLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHBhbiAgQSB2YWx1ZSBvZiAtMS4wIGlzIGFsbCB0aGUgd2F5IGxlZnQgYW5kIDEuMCBpcyBhbGwgdGhlIHdheSByaWdodC5cbiAgICogQHBhcmFtICB7TnVtYmVyfSBpZCAob3B0aW9uYWwpIFRoZSBzb3VuZCBJRC4gSWYgbm9uZSBpcyBwYXNzZWQsIGFsbCBpbiBncm91cCB3aWxsIGJlIHVwZGF0ZWQuXG4gICAqIEByZXR1cm4ge0hvd2wvTnVtYmVyfSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgc3RlcmVvIHBhbm5pbmcgdmFsdWUuXG4gICAqL1xuICBIb3dsLnByb3RvdHlwZS5zdGVyZW8gPSBmdW5jdGlvbihwYW4sIGlkKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gSWYgdGhlIHNvdW5kIGhhc24ndCBsb2FkZWQsIGFkZCBpdCB0byB0aGUgbG9hZCBxdWV1ZSB0byBjaGFuZ2Ugc3RlcmVvIHBhbiB3aGVuIGNhcGFibGUuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgIGV2ZW50OiAnc3RlcmVvJyxcbiAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnN0ZXJlbyhwYW4sIGlkKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG5cbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGZvciBQYW5uZXJTdGVyZW9Ob2RlIHN1cHBvcnQgYW5kIGZhbGxiYWNrIHRvIFBhbm5lck5vZGUgaWYgaXQgZG9lc24ndCBleGlzdC5cbiAgICB2YXIgcGFubmVyVHlwZSA9ICh0eXBlb2YgSG93bGVyLmN0eC5jcmVhdGVTdGVyZW9QYW5uZXIgPT09ICd1bmRlZmluZWQnKSA/ICdzcGF0aWFsJyA6ICdzdGVyZW8nO1xuXG4gICAgLy8gU2V0dXAgdGhlIGdyb3VwJ3Mgc3RlcmVvIHBhbm5pbmcgaWYgbm8gSUQgaXMgcGFzc2VkLlxuICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAvLyBSZXR1cm4gdGhlIGdyb3VwJ3Mgc3RlcmVvIHBhbm5pbmcgaWYgbm8gcGFyYW1ldGVycyBhcmUgcGFzc2VkLlxuICAgICAgaWYgKHR5cGVvZiBwYW4gPT09ICdudW1iZXInKSB7XG4gICAgICAgIHNlbGYuX3N0ZXJlbyA9IHBhbjtcbiAgICAgICAgc2VsZi5fcG9zID0gW3BhbiwgMCwgMF07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gc2VsZi5fc3RlcmVvO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3RyZW8gcGFubmluZyBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgcGFuID09PSAnbnVtYmVyJykge1xuICAgICAgICAgIHNvdW5kLl9zdGVyZW8gPSBwYW47XG4gICAgICAgICAgc291bmQuX3BvcyA9IFtwYW4sIDAsIDBdO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAvLyBJZiB3ZSBhcmUgZmFsbGluZyBiYWNrLCBtYWtlIHN1cmUgdGhlIHBhbm5pbmdNb2RlbCBpcyBlcXVhbHBvd2VyLlxuICAgICAgICAgICAgc291bmQuX3Bhbm5lckF0dHIucGFubmluZ01vZGVsID0gJ2VxdWFscG93ZXInO1xuXG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHBhbm5lciBzZXR1cCBhbmQgY3JlYXRlIGEgbmV3IG9uZSBpZiBub3QuXG4gICAgICAgICAgICBpZiAoIXNvdW5kLl9wYW5uZXIgfHwgIXNvdW5kLl9wYW5uZXIucGFuKSB7XG4gICAgICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCBwYW5uZXJUeXBlKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgaWYgKHBhbm5lclR5cGUgPT09ICdzcGF0aWFsJykge1xuICAgICAgICAgICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YLnNldFZhbHVlQXRUaW1lKHBhbiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblkuc2V0VmFsdWVBdFRpbWUoMCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblouc2V0VmFsdWVBdFRpbWUoMCwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5zZXRQb3NpdGlvbihwYW4sIDAsIDApO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBhbi5zZXRWYWx1ZUF0VGltZShwYW4sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ3N0ZXJlbycsIHNvdW5kLl9pZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kLl9zdGVyZW87XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgM0Qgc3BhdGlhbCBwb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlIGZvciB0aGlzIHNvdW5kIG9yIGdyb3VwIHJlbGF0aXZlIHRvIHRoZSBnbG9iYWwgbGlzdGVuZXIuXG4gICAqIEBwYXJhbSAge051bWJlcn0geCAgVGhlIHgtcG9zaXRpb24gb2YgdGhlIGF1ZGlvIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5ICBUaGUgeS1wb3NpdGlvbiBvZiB0aGUgYXVkaW8gc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogIFRoZSB6LXBvc2l0aW9uIG9mIHRoZSBhdWRpbyBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0gaWQgKG9wdGlvbmFsKSBUaGUgc291bmQgSUQuIElmIG5vbmUgaXMgcGFzc2VkLCBhbGwgaW4gZ3JvdXAgd2lsbCBiZSB1cGRhdGVkLlxuICAgKiBAcmV0dXJuIHtIb3dsL0FycmF5fSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgM0Qgc3BhdGlhbCBwb3NpdGlvbjogW3gsIHksIHpdLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUucG9zID0gZnVuY3Rpb24oeCwgeSwgeiwgaWQpIHtcbiAgICB2YXIgc2VsZiA9IHRoaXM7XG5cbiAgICAvLyBTdG9wIHJpZ2h0IGhlcmUgaWYgbm90IHVzaW5nIFdlYiBBdWRpby5cbiAgICBpZiAoIXNlbGYuX3dlYkF1ZGlvKSB7XG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBJZiB0aGUgc291bmQgaGFzbid0IGxvYWRlZCwgYWRkIGl0IHRvIHRoZSBsb2FkIHF1ZXVlIHRvIGNoYW5nZSBwb3NpdGlvbiB3aGVuIGNhcGFibGUuXG4gICAgaWYgKHNlbGYuX3N0YXRlICE9PSAnbG9hZGVkJykge1xuICAgICAgc2VsZi5fcXVldWUucHVzaCh7XG4gICAgICAgIGV2ZW50OiAncG9zJyxcbiAgICAgICAgYWN0aW9uOiBmdW5jdGlvbigpIHtcbiAgICAgICAgICBzZWxmLnBvcyh4LCB5LCB6LCBpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gMCA6IHk7XG4gICAgeiA9ICh0eXBlb2YgeiAhPT0gJ251bWJlcicpID8gLTAuNSA6IHo7XG5cbiAgICAvLyBTZXR1cCB0aGUgZ3JvdXAncyBzcGF0aWFsIHBvc2l0aW9uIGlmIG5vIElEIGlzIHBhc3NlZC5cbiAgICBpZiAodHlwZW9mIGlkID09PSAndW5kZWZpbmVkJykge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHNwYXRpYWwgcG9zaXRpb24gaWYgbm8gcGFyYW1ldGVycyBhcmUgcGFzc2VkLlxuICAgICAgaWYgKHR5cGVvZiB4ID09PSAnbnVtYmVyJykge1xuICAgICAgICBzZWxmLl9wb3MgPSBbeCwgeSwgel07XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gc2VsZi5fcG9zO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3BhdGlhbCBwb3NpdGlvbiBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgICBzb3VuZC5fcG9zID0gW3gsIHksIHpdO1xuXG4gICAgICAgICAgaWYgKHNvdW5kLl9ub2RlKSB7XG4gICAgICAgICAgICAvLyBDaGVjayBpZiB0aGVyZSBpcyBhIHBhbm5lciBzZXR1cCBhbmQgY3JlYXRlIGEgbmV3IG9uZSBpZiBub3QuXG4gICAgICAgICAgICBpZiAoIXNvdW5kLl9wYW5uZXIgfHwgc291bmQuX3Bhbm5lci5wYW4pIHtcbiAgICAgICAgICAgICAgc2V0dXBQYW5uZXIoc291bmQsICdzcGF0aWFsJyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5wb3NpdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YLnNldFZhbHVlQXRUaW1lKHgsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWS5zZXRWYWx1ZUF0VGltZSh5LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblouc2V0VmFsdWVBdFRpbWUoeiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnNldFBvc2l0aW9uKHgsIHksIHopO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ3BvcycsIHNvdW5kLl9pZCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcmV0dXJuIHNvdW5kLl9wb3M7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKipcbiAgICogR2V0L3NldCB0aGUgZGlyZWN0aW9uIHRoZSBhdWRpbyBzb3VyY2UgaXMgcG9pbnRpbmcgaW4gdGhlIDNEIGNhcnRlc2lhbiBjb29yZGluYXRlXG4gICAqIHNwYWNlLiBEZXBlbmRpbmcgb24gaG93IGRpcmVjdGlvbiB0aGUgc291bmQgaXMsIGJhc2VkIG9uIHRoZSBgY29uZWAgYXR0cmlidXRlcyxcbiAgICogYSBzb3VuZCBwb2ludGluZyBhd2F5IGZyb20gdGhlIGxpc3RlbmVyIGNhbiBiZSBxdWlldCBvciBzaWxlbnQuXG4gICAqIEBwYXJhbSAge051bWJlcn0geCAgVGhlIHgtb3JpZW50YXRpb24gb2YgdGhlIHNvdXJjZS5cbiAgICogQHBhcmFtICB7TnVtYmVyfSB5ICBUaGUgeS1vcmllbnRhdGlvbiBvZiB0aGUgc291cmNlLlxuICAgKiBAcGFyYW0gIHtOdW1iZXJ9IHogIFRoZSB6LW9yaWVudGF0aW9uIG9mIHRoZSBzb3VyY2UuXG4gICAqIEBwYXJhbSAge051bWJlcn0gaWQgKG9wdGlvbmFsKSBUaGUgc291bmQgSUQuIElmIG5vbmUgaXMgcGFzc2VkLCBhbGwgaW4gZ3JvdXAgd2lsbCBiZSB1cGRhdGVkLlxuICAgKiBAcmV0dXJuIHtIb3dsL0FycmF5fSAgICBSZXR1cm5zIHNlbGYgb3IgdGhlIGN1cnJlbnQgM0Qgc3BhdGlhbCBvcmllbnRhdGlvbjogW3gsIHksIHpdLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUub3JpZW50YXRpb24gPSBmdW5jdGlvbih4LCB5LCB6LCBpZCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcblxuICAgIC8vIFN0b3AgcmlnaHQgaGVyZSBpZiBub3QgdXNpbmcgV2ViIEF1ZGlvLlxuICAgIGlmICghc2VsZi5fd2ViQXVkaW8pIHtcbiAgICAgIHJldHVybiBzZWxmO1xuICAgIH1cblxuICAgIC8vIElmIHRoZSBzb3VuZCBoYXNuJ3QgbG9hZGVkLCBhZGQgaXQgdG8gdGhlIGxvYWQgcXVldWUgdG8gY2hhbmdlIG9yaWVudGF0aW9uIHdoZW4gY2FwYWJsZS5cbiAgICBpZiAoc2VsZi5fc3RhdGUgIT09ICdsb2FkZWQnKSB7XG4gICAgICBzZWxmLl9xdWV1ZS5wdXNoKHtcbiAgICAgICAgZXZlbnQ6ICdvcmllbnRhdGlvbicsXG4gICAgICAgIGFjdGlvbjogZnVuY3Rpb24oKSB7XG4gICAgICAgICAgc2VsZi5vcmllbnRhdGlvbih4LCB5LCB6LCBpZCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICByZXR1cm4gc2VsZjtcbiAgICB9XG5cbiAgICAvLyBTZXQgdGhlIGRlZmF1bHRzIGZvciBvcHRpb25hbCAneScgJiAneicuXG4gICAgeSA9ICh0eXBlb2YgeSAhPT0gJ251bWJlcicpID8gc2VsZi5fb3JpZW50YXRpb25bMV0gOiB5O1xuICAgIHogPSAodHlwZW9mIHogIT09ICdudW1iZXInKSA/IHNlbGYuX29yaWVudGF0aW9uWzJdIDogejtcblxuICAgIC8vIFNldHVwIHRoZSBncm91cCdzIHNwYXRpYWwgb3JpZW50YXRpb24gaWYgbm8gSUQgaXMgcGFzc2VkLlxuICAgIGlmICh0eXBlb2YgaWQgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAvLyBSZXR1cm4gdGhlIGdyb3VwJ3Mgc3BhdGlhbCBvcmllbnRhdGlvbiBpZiBubyBwYXJhbWV0ZXJzIGFyZSBwYXNzZWQuXG4gICAgICBpZiAodHlwZW9mIHggPT09ICdudW1iZXInKSB7XG4gICAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gW3gsIHksIHpdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcmV0dXJuIHNlbGYuX29yaWVudGF0aW9uO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENoYW5nZSB0aGUgc3BhdGlhbCBvcmllbnRhdGlvbiBvZiBvbmUgb3IgYWxsIHNvdW5kcyBpbiBncm91cC5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIC8vIEdldCB0aGUgc291bmQuXG4gICAgICB2YXIgc291bmQgPSBzZWxmLl9zb3VuZEJ5SWQoaWRzW2ldKTtcblxuICAgICAgaWYgKHNvdW5kKSB7XG4gICAgICAgIGlmICh0eXBlb2YgeCA9PT0gJ251bWJlcicpIHtcbiAgICAgICAgICBzb3VuZC5fb3JpZW50YXRpb24gPSBbeCwgeSwgel07XG5cbiAgICAgICAgICBpZiAoc291bmQuX25vZGUpIHtcbiAgICAgICAgICAgIC8vIENoZWNrIGlmIHRoZXJlIGlzIGEgcGFubmVyIHNldHVwIGFuZCBjcmVhdGUgYSBuZXcgb25lIGlmIG5vdC5cbiAgICAgICAgICAgIGlmICghc291bmQuX3Bhbm5lcikge1xuICAgICAgICAgICAgICAvLyBNYWtlIHN1cmUgd2UgaGF2ZSBhIHBvc2l0aW9uIHRvIHNldHVwIHRoZSBub2RlIHdpdGguXG4gICAgICAgICAgICAgIGlmICghc291bmQuX3Bvcykge1xuICAgICAgICAgICAgICAgIHNvdW5kLl9wb3MgPSBzZWxmLl9wb3MgfHwgWzAsIDAsIC0wLjVdO1xuICAgICAgICAgICAgICB9XG5cbiAgICAgICAgICAgICAgc2V0dXBQYW5uZXIoc291bmQsICdzcGF0aWFsJyk7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlmICh0eXBlb2Ygc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblggIT09ICd1bmRlZmluZWQnKSB7XG4gICAgICAgICAgICAgIHNvdW5kLl9wYW5uZXIub3JpZW50YXRpb25YLnNldFZhbHVlQXRUaW1lKHgsIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWS5zZXRWYWx1ZUF0VGltZSh5LCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblouc2V0VmFsdWVBdFRpbWUoeiwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBzb3VuZC5fcGFubmVyLnNldE9yaWVudGF0aW9uKHgsIHksIHopO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIHNlbGYuX2VtaXQoJ29yaWVudGF0aW9uJywgc291bmQuX2lkKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByZXR1cm4gc291bmQuX29yaWVudGF0aW9uO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGY7XG4gIH07XG5cbiAgLyoqXG4gICAqIEdldC9zZXQgdGhlIHBhbm5lciBub2RlJ3MgYXR0cmlidXRlcyBmb3IgYSBzb3VuZCBvciBncm91cCBvZiBzb3VuZHMuXG4gICAqIFRoaXMgbWV0aG9kIGNhbiBvcHRpb25hbGwgdGFrZSAwLCAxIG9yIDIgYXJndW1lbnRzLlxuICAgKiAgIHBhbm5lckF0dHIoKSAtPiBSZXR1cm5zIHRoZSBncm91cCdzIHZhbHVlcy5cbiAgICogICBwYW5uZXJBdHRyKGlkKSAtPiBSZXR1cm5zIHRoZSBzb3VuZCBpZCdzIHZhbHVlcy5cbiAgICogICBwYW5uZXJBdHRyKG8pIC0+IFNldCdzIHRoZSB2YWx1ZXMgb2YgYWxsIHNvdW5kcyBpbiB0aGlzIEhvd2wgZ3JvdXAuXG4gICAqICAgcGFubmVyQXR0cihvLCBpZCkgLT4gU2V0J3MgdGhlIHZhbHVlcyBvZiBwYXNzZWQgc291bmQgaWQuXG4gICAqXG4gICAqICAgQXR0cmlidXRlczpcbiAgICogICAgIGNvbmVJbm5lckFuZ2xlIC0gKDM2MCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyBhbiBhbmdsZSwgaW4gZGVncmVlcyxcbiAgICogICAgICAgICAgICAgICAgICAgICAgaW5zaWRlIG9mIHdoaWNoIHRoZXJlIHdpbGwgYmUgbm8gdm9sdW1lIHJlZHVjdGlvbi5cbiAgICogICAgIGNvbmVPdXRlckFuZ2xlIC0gKDM2MCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyBhbiBhbmdsZSwgaW4gZGVncmVlcyxcbiAgICogICAgICAgICAgICAgICAgICAgICAgb3V0c2lkZSBvZiB3aGljaCB0aGUgdm9sdW1lIHdpbGwgYmUgcmVkdWNlZCB0byBhIGNvbnN0YW50IHZhbHVlIG9mIGBjb25lT3V0ZXJHYWluYC5cbiAgICogICAgIGNvbmVPdXRlckdhaW4gLSAoMCBieSBkZWZhdWx0KSBBIHBhcmFtZXRlciBmb3IgZGlyZWN0aW9uYWwgYXVkaW8gc291cmNlcywgdGhpcyBpcyB0aGUgZ2FpbiBvdXRzaWRlIG9mIHRoZVxuICAgKiAgICAgICAgICAgICAgICAgICAgIGBjb25lT3V0ZXJBbmdsZWAuIEl0IGlzIGEgbGluZWFyIHZhbHVlIGluIHRoZSByYW5nZSBgWzAsIDFdYC5cbiAgICogICAgIGRpc3RhbmNlTW9kZWwgLSAoJ2ludmVyc2UnIGJ5IGRlZmF1bHQpIERldGVybWluZXMgYWxnb3JpdGhtIHVzZWQgdG8gcmVkdWNlIHZvbHVtZSBhcyBhdWRpbyBtb3ZlcyBhd2F5IGZyb21cbiAgICogICAgICAgICAgICAgICAgICAgICBsaXN0ZW5lci4gQ2FuIGJlIGBsaW5lYXJgLCBgaW52ZXJzZWAgb3IgYGV4cG9uZW50aWFsLlxuICAgKiAgICAgbWF4RGlzdGFuY2UgLSAoMTAwMDAgYnkgZGVmYXVsdCkgVGhlIG1heGltdW0gZGlzdGFuY2UgYmV0d2VlbiBzb3VyY2UgYW5kIGxpc3RlbmVyLCBhZnRlciB3aGljaCB0aGUgdm9sdW1lXG4gICAqICAgICAgICAgICAgICAgICAgIHdpbGwgbm90IGJlIHJlZHVjZWQgYW55IGZ1cnRoZXIuXG4gICAqICAgICByZWZEaXN0YW5jZSAtICgxIGJ5IGRlZmF1bHQpIEEgcmVmZXJlbmNlIGRpc3RhbmNlIGZvciByZWR1Y2luZyB2b2x1bWUgYXMgc291cmNlIG1vdmVzIGZ1cnRoZXIgZnJvbSB0aGUgbGlzdGVuZXIuXG4gICAqICAgICAgICAgICAgICAgICAgIFRoaXMgaXMgc2ltcGx5IGEgdmFyaWFibGUgb2YgdGhlIGRpc3RhbmNlIG1vZGVsIGFuZCBoYXMgYSBkaWZmZXJlbnQgZWZmZWN0IGRlcGVuZGluZyBvbiB3aGljaCBtb2RlbFxuICAgKiAgICAgICAgICAgICAgICAgICBpcyB1c2VkIGFuZCB0aGUgc2NhbGUgb2YgeW91ciBjb29yZGluYXRlcy4gR2VuZXJhbGx5LCB2b2x1bWUgd2lsbCBiZSBlcXVhbCB0byAxIGF0IHRoaXMgZGlzdGFuY2UuXG4gICAqICAgICByb2xsb2ZmRmFjdG9yIC0gKDEgYnkgZGVmYXVsdCkgSG93IHF1aWNrbHkgdGhlIHZvbHVtZSByZWR1Y2VzIGFzIHNvdXJjZSBtb3ZlcyBmcm9tIGxpc3RlbmVyLiBUaGlzIGlzIHNpbXBseSBhXG4gICAqICAgICAgICAgICAgICAgICAgICAgdmFyaWFibGUgb2YgdGhlIGRpc3RhbmNlIG1vZGVsIGFuZCBjYW4gYmUgaW4gdGhlIHJhbmdlIG9mIGBbMCwgMV1gIHdpdGggYGxpbmVhcmAgYW5kIGBbMCwgXHUyMjFFXWBcbiAgICogICAgICAgICAgICAgICAgICAgICB3aXRoIGBpbnZlcnNlYCBhbmQgYGV4cG9uZW50aWFsYC5cbiAgICogICAgIHBhbm5pbmdNb2RlbCAtICgnSFJURicgYnkgZGVmYXVsdCkgRGV0ZXJtaW5lcyB3aGljaCBzcGF0aWFsaXphdGlvbiBhbGdvcml0aG0gaXMgdXNlZCB0byBwb3NpdGlvbiBhdWRpby5cbiAgICogICAgICAgICAgICAgICAgICAgICBDYW4gYmUgYEhSVEZgIG9yIGBlcXVhbHBvd2VyYC5cbiAgICpcbiAgICogQHJldHVybiB7SG93bC9PYmplY3R9IFJldHVybnMgc2VsZiBvciBjdXJyZW50IHBhbm5lciBhdHRyaWJ1dGVzLlxuICAgKi9cbiAgSG93bC5wcm90b3R5cGUucGFubmVyQXR0ciA9IGZ1bmN0aW9uKCkge1xuICAgIHZhciBzZWxmID0gdGhpcztcbiAgICB2YXIgYXJncyA9IGFyZ3VtZW50cztcbiAgICB2YXIgbywgaWQsIHNvdW5kO1xuXG4gICAgLy8gU3RvcCByaWdodCBoZXJlIGlmIG5vdCB1c2luZyBXZWIgQXVkaW8uXG4gICAgaWYgKCFzZWxmLl93ZWJBdWRpbykge1xuICAgICAgcmV0dXJuIHNlbGY7XG4gICAgfVxuXG4gICAgLy8gRGV0ZXJtaW5lIHRoZSB2YWx1ZXMgYmFzZWQgb24gYXJndW1lbnRzLlxuICAgIGlmIChhcmdzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgLy8gUmV0dXJuIHRoZSBncm91cCdzIHBhbm5lciBhdHRyaWJ1dGUgdmFsdWVzLlxuICAgICAgcmV0dXJuIHNlbGYuX3Bhbm5lckF0dHI7XG4gICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMSkge1xuICAgICAgaWYgKHR5cGVvZiBhcmdzWzBdID09PSAnb2JqZWN0Jykge1xuICAgICAgICBvID0gYXJnc1swXTtcblxuICAgICAgICAvLyBTZXQgdGhlIGdyb3UncyBwYW5uZXIgYXR0cmlidXRlIHZhbHVlcy5cbiAgICAgICAgaWYgKHR5cGVvZiBpZCA9PT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgICBpZiAoIW8ucGFubmVyQXR0cikge1xuICAgICAgICAgICAgby5wYW5uZXJBdHRyID0ge1xuICAgICAgICAgICAgICBjb25lSW5uZXJBbmdsZTogby5jb25lSW5uZXJBbmdsZSxcbiAgICAgICAgICAgICAgY29uZU91dGVyQW5nbGU6IG8uY29uZU91dGVyQW5nbGUsXG4gICAgICAgICAgICAgIGNvbmVPdXRlckdhaW46IG8uY29uZU91dGVyR2FpbixcbiAgICAgICAgICAgICAgZGlzdGFuY2VNb2RlbDogby5kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgICAgICBtYXhEaXN0YW5jZTogby5tYXhEaXN0YW5jZSxcbiAgICAgICAgICAgICAgcmVmRGlzdGFuY2U6IG8ucmVmRGlzdGFuY2UsXG4gICAgICAgICAgICAgIHJvbGxvZmZGYWN0b3I6IG8ucm9sbG9mZkZhY3RvcixcbiAgICAgICAgICAgICAgcGFubmluZ01vZGVsOiBvLnBhbm5pbmdNb2RlbFxuICAgICAgICAgICAgfTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLl9wYW5uZXJBdHRyID0ge1xuICAgICAgICAgICAgY29uZUlubmVyQW5nbGU6IHR5cGVvZiBvLnBhbm5lckF0dHIuY29uZUlubmVyQW5nbGUgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmNvbmVJbm5lckFuZ2xlIDogc2VsZi5fY29uZUlubmVyQW5nbGUsXG4gICAgICAgICAgICBjb25lT3V0ZXJBbmdsZTogdHlwZW9mIG8ucGFubmVyQXR0ci5jb25lT3V0ZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIuY29uZU91dGVyQW5nbGUgOiBzZWxmLl9jb25lT3V0ZXJBbmdsZSxcbiAgICAgICAgICAgIGNvbmVPdXRlckdhaW46IHR5cGVvZiBvLnBhbm5lckF0dHIuY29uZU91dGVyR2FpbiAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIuY29uZU91dGVyR2FpbiA6IHNlbGYuX2NvbmVPdXRlckdhaW4sXG4gICAgICAgICAgICBkaXN0YW5jZU1vZGVsOiB0eXBlb2Ygby5wYW5uZXJBdHRyLmRpc3RhbmNlTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLmRpc3RhbmNlTW9kZWwgOiBzZWxmLl9kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgICAgbWF4RGlzdGFuY2U6IHR5cGVvZiBvLnBhbm5lckF0dHIubWF4RGlzdGFuY2UgIT09ICd1bmRlZmluZWQnID8gby5wYW5uZXJBdHRyLm1heERpc3RhbmNlIDogc2VsZi5fbWF4RGlzdGFuY2UsXG4gICAgICAgICAgICByZWZEaXN0YW5jZTogdHlwZW9mIG8ucGFubmVyQXR0ci5yZWZEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIucmVmRGlzdGFuY2UgOiBzZWxmLl9yZWZEaXN0YW5jZSxcbiAgICAgICAgICAgIHJvbGxvZmZGYWN0b3I6IHR5cGVvZiBvLnBhbm5lckF0dHIucm9sbG9mZkZhY3RvciAhPT0gJ3VuZGVmaW5lZCcgPyBvLnBhbm5lckF0dHIucm9sbG9mZkZhY3RvciA6IHNlbGYuX3JvbGxvZmZGYWN0b3IsXG4gICAgICAgICAgICBwYW5uaW5nTW9kZWw6IHR5cGVvZiBvLnBhbm5lckF0dHIucGFubmluZ01vZGVsICE9PSAndW5kZWZpbmVkJyA/IG8ucGFubmVyQXR0ci5wYW5uaW5nTW9kZWwgOiBzZWxmLl9wYW5uaW5nTW9kZWxcbiAgICAgICAgICB9O1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBSZXR1cm4gdGhpcyBzb3VuZCdzIHBhbm5lciBhdHRyaWJ1dGUgdmFsdWVzLlxuICAgICAgICBzb3VuZCA9IHNlbGYuX3NvdW5kQnlJZChwYXJzZUludChhcmdzWzBdLCAxMCkpO1xuICAgICAgICByZXR1cm4gc291bmQgPyBzb3VuZC5fcGFubmVyQXR0ciA6IHNlbGYuX3Bhbm5lckF0dHI7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChhcmdzLmxlbmd0aCA9PT0gMikge1xuICAgICAgbyA9IGFyZ3NbMF07XG4gICAgICBpZCA9IHBhcnNlSW50KGFyZ3NbMV0sIDEwKTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgdGhlIHZhbHVlcyBvZiB0aGUgc3BlY2lmaWVkIHNvdW5kcy5cbiAgICB2YXIgaWRzID0gc2VsZi5fZ2V0U291bmRJZHMoaWQpO1xuICAgIGZvciAodmFyIGk9MDsgaTxpZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHNvdW5kID0gc2VsZi5fc291bmRCeUlkKGlkc1tpXSk7XG5cbiAgICAgIGlmIChzb3VuZCkge1xuICAgICAgICAvLyBNZXJnZSB0aGUgbmV3IHZhbHVlcyBpbnRvIHRoZSBzb3VuZC5cbiAgICAgICAgdmFyIHBhID0gc291bmQuX3Bhbm5lckF0dHI7XG4gICAgICAgIHBhID0ge1xuICAgICAgICAgIGNvbmVJbm5lckFuZ2xlOiB0eXBlb2Ygby5jb25lSW5uZXJBbmdsZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLmNvbmVJbm5lckFuZ2xlIDogcGEuY29uZUlubmVyQW5nbGUsXG4gICAgICAgICAgY29uZU91dGVyQW5nbGU6IHR5cGVvZiBvLmNvbmVPdXRlckFuZ2xlICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyQW5nbGUgOiBwYS5jb25lT3V0ZXJBbmdsZSxcbiAgICAgICAgICBjb25lT3V0ZXJHYWluOiB0eXBlb2Ygby5jb25lT3V0ZXJHYWluICE9PSAndW5kZWZpbmVkJyA/IG8uY29uZU91dGVyR2FpbiA6IHBhLmNvbmVPdXRlckdhaW4sXG4gICAgICAgICAgZGlzdGFuY2VNb2RlbDogdHlwZW9mIG8uZGlzdGFuY2VNb2RlbCAhPT0gJ3VuZGVmaW5lZCcgPyBvLmRpc3RhbmNlTW9kZWwgOiBwYS5kaXN0YW5jZU1vZGVsLFxuICAgICAgICAgIG1heERpc3RhbmNlOiB0eXBlb2Ygby5tYXhEaXN0YW5jZSAhPT0gJ3VuZGVmaW5lZCcgPyBvLm1heERpc3RhbmNlIDogcGEubWF4RGlzdGFuY2UsXG4gICAgICAgICAgcmVmRGlzdGFuY2U6IHR5cGVvZiBvLnJlZkRpc3RhbmNlICE9PSAndW5kZWZpbmVkJyA/IG8ucmVmRGlzdGFuY2UgOiBwYS5yZWZEaXN0YW5jZSxcbiAgICAgICAgICByb2xsb2ZmRmFjdG9yOiB0eXBlb2Ygby5yb2xsb2ZmRmFjdG9yICE9PSAndW5kZWZpbmVkJyA/IG8ucm9sbG9mZkZhY3RvciA6IHBhLnJvbGxvZmZGYWN0b3IsXG4gICAgICAgICAgcGFubmluZ01vZGVsOiB0eXBlb2Ygby5wYW5uaW5nTW9kZWwgIT09ICd1bmRlZmluZWQnID8gby5wYW5uaW5nTW9kZWwgOiBwYS5wYW5uaW5nTW9kZWxcbiAgICAgICAgfTtcblxuICAgICAgICAvLyBDcmVhdGUgYSBuZXcgcGFubmVyIG5vZGUgaWYgb25lIGRvZXNuJ3QgYWxyZWFkeSBleGlzdC5cbiAgICAgICAgdmFyIHBhbm5lciA9IHNvdW5kLl9wYW5uZXI7XG4gICAgICAgIGlmICghcGFubmVyKSB7XG4gICAgICAgICAgLy8gTWFrZSBzdXJlIHdlIGhhdmUgYSBwb3NpdGlvbiB0byBzZXR1cCB0aGUgbm9kZSB3aXRoLlxuICAgICAgICAgIGlmICghc291bmQuX3Bvcykge1xuICAgICAgICAgICAgc291bmQuX3BvcyA9IHNlbGYuX3BvcyB8fCBbMCwgMCwgLTAuNV07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgLy8gQ3JlYXRlIGEgbmV3IHBhbm5lciBub2RlLlxuICAgICAgICAgIHNldHVwUGFubmVyKHNvdW5kLCAnc3BhdGlhbCcpO1xuICAgICAgICAgIHBhbm5lciA9IHNvdW5kLl9wYW5uZXJcbiAgICAgICAgfVxuXG4gICAgICAgIC8vIFVwZGF0ZSB0aGUgcGFubmVyIHZhbHVlcyBvciBjcmVhdGUgYSBuZXcgcGFubmVyIGlmIG5vbmUgZXhpc3RzLlxuICAgICAgICBwYW5uZXIuY29uZUlubmVyQW5nbGUgPSBwYS5jb25lSW5uZXJBbmdsZTtcbiAgICAgICAgcGFubmVyLmNvbmVPdXRlckFuZ2xlID0gcGEuY29uZU91dGVyQW5nbGU7XG4gICAgICAgIHBhbm5lci5jb25lT3V0ZXJHYWluID0gcGEuY29uZU91dGVyR2FpbjtcbiAgICAgICAgcGFubmVyLmRpc3RhbmNlTW9kZWwgPSBwYS5kaXN0YW5jZU1vZGVsO1xuICAgICAgICBwYW5uZXIubWF4RGlzdGFuY2UgPSBwYS5tYXhEaXN0YW5jZTtcbiAgICAgICAgcGFubmVyLnJlZkRpc3RhbmNlID0gcGEucmVmRGlzdGFuY2U7XG4gICAgICAgIHBhbm5lci5yb2xsb2ZmRmFjdG9yID0gcGEucm9sbG9mZkZhY3RvcjtcbiAgICAgICAgcGFubmVyLnBhbm5pbmdNb2RlbCA9IHBhLnBhbm5pbmdNb2RlbDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gc2VsZjtcbiAgfTtcblxuICAvKiogU2luZ2xlIFNvdW5kIE1ldGhvZHMgKiovXG4gIC8qKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKiovXG5cbiAgLyoqXG4gICAqIEFkZCBuZXcgcHJvcGVydGllcyB0byB0aGUgY29yZSBTb3VuZCBpbml0LlxuICAgKiBAcGFyYW0gIHtGdW5jdGlvbn0gX3N1cGVyIENvcmUgU291bmQgaW5pdCBtZXRob2QuXG4gICAqIEByZXR1cm4ge1NvdW5kfVxuICAgKi9cbiAgU291bmQucHJvdG90eXBlLmluaXQgPSAoZnVuY3Rpb24oX3N1cGVyKSB7XG4gICAgcmV0dXJuIGZ1bmN0aW9uKCkge1xuICAgICAgdmFyIHNlbGYgPSB0aGlzO1xuICAgICAgdmFyIHBhcmVudCA9IHNlbGYuX3BhcmVudDtcblxuICAgICAgLy8gU2V0dXAgdXNlci1kZWZpbmVkIGRlZmF1bHQgcHJvcGVydGllcy5cbiAgICAgIHNlbGYuX29yaWVudGF0aW9uID0gcGFyZW50Ll9vcmllbnRhdGlvbjtcbiAgICAgIHNlbGYuX3N0ZXJlbyA9IHBhcmVudC5fc3RlcmVvO1xuICAgICAgc2VsZi5fcG9zID0gcGFyZW50Ll9wb3M7XG4gICAgICBzZWxmLl9wYW5uZXJBdHRyID0gcGFyZW50Ll9wYW5uZXJBdHRyO1xuXG4gICAgICAvLyBDb21wbGV0ZSBpbml0aWxpemF0aW9uIHdpdGggaG93bGVyLmpzIGNvcmUgU291bmQncyBpbml0IGZ1bmN0aW9uLlxuICAgICAgX3N1cGVyLmNhbGwodGhpcyk7XG5cbiAgICAgIC8vIElmIGEgc3RlcmVvIG9yIHBvc2l0aW9uIHdhcyBzcGVjaWZpZWQsIHNldCBpdCB1cC5cbiAgICAgIGlmIChzZWxmLl9zdGVyZW8pIHtcbiAgICAgICAgcGFyZW50LnN0ZXJlbyhzZWxmLl9zdGVyZW8pO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLl9wb3MpIHtcbiAgICAgICAgcGFyZW50LnBvcyhzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdLCBzZWxmLl9pZCk7XG4gICAgICB9XG4gICAgfTtcbiAgfSkoU291bmQucHJvdG90eXBlLmluaXQpO1xuXG4gIC8qKlxuICAgKiBPdmVycmlkZSB0aGUgU291bmQucmVzZXQgbWV0aG9kIHRvIGNsZWFuIHVwIHByb3BlcnRpZXMgZnJvbSB0aGUgc3BhdGlhbCBwbHVnaW4uXG4gICAqIEBwYXJhbSAge0Z1bmN0aW9ufSBfc3VwZXIgU291bmQgcmVzZXQgbWV0aG9kLlxuICAgKiBAcmV0dXJuIHtTb3VuZH1cbiAgICovXG4gIFNvdW5kLnByb3RvdHlwZS5yZXNldCA9IChmdW5jdGlvbihfc3VwZXIpIHtcbiAgICByZXR1cm4gZnVuY3Rpb24oKSB7XG4gICAgICB2YXIgc2VsZiA9IHRoaXM7XG4gICAgICB2YXIgcGFyZW50ID0gc2VsZi5fcGFyZW50O1xuXG4gICAgICAvLyBSZXNldCBhbGwgc3BhdGlhbCBwbHVnaW4gcHJvcGVydGllcyBvbiB0aGlzIHNvdW5kLlxuICAgICAgc2VsZi5fb3JpZW50YXRpb24gPSBwYXJlbnQuX29yaWVudGF0aW9uO1xuICAgICAgc2VsZi5fc3RlcmVvID0gcGFyZW50Ll9zdGVyZW87XG4gICAgICBzZWxmLl9wb3MgPSBwYXJlbnQuX3BvcztcbiAgICAgIHNlbGYuX3Bhbm5lckF0dHIgPSBwYXJlbnQuX3Bhbm5lckF0dHI7XG5cbiAgICAgIC8vIElmIGEgc3RlcmVvIG9yIHBvc2l0aW9uIHdhcyBzcGVjaWZpZWQsIHNldCBpdCB1cC5cbiAgICAgIGlmIChzZWxmLl9zdGVyZW8pIHtcbiAgICAgICAgcGFyZW50LnN0ZXJlbyhzZWxmLl9zdGVyZW8pO1xuICAgICAgfSBlbHNlIGlmIChzZWxmLl9wb3MpIHtcbiAgICAgICAgcGFyZW50LnBvcyhzZWxmLl9wb3NbMF0sIHNlbGYuX3Bvc1sxXSwgc2VsZi5fcG9zWzJdLCBzZWxmLl9pZCk7XG4gICAgICB9IGVsc2UgaWYgKHNlbGYuX3Bhbm5lcikge1xuICAgICAgICAvLyBEaXNjb25uZWN0IHRoZSBwYW5uZXIuXG4gICAgICAgIHNlbGYuX3Bhbm5lci5kaXNjb25uZWN0KDApO1xuICAgICAgICBzZWxmLl9wYW5uZXIgPSB1bmRlZmluZWQ7XG4gICAgICAgIHBhcmVudC5fcmVmcmVzaEJ1ZmZlcihzZWxmKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ29tcGxldGUgcmVzZXR0aW5nIG9mIHRoZSBzb3VuZC5cbiAgICAgIHJldHVybiBfc3VwZXIuY2FsbCh0aGlzKTtcbiAgICB9O1xuICB9KShTb3VuZC5wcm90b3R5cGUucmVzZXQpO1xuXG4gIC8qKiBIZWxwZXIgTWV0aG9kcyAqKi9cbiAgLyoqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKioqKi9cblxuICAvKipcbiAgICogQ3JlYXRlIGEgbmV3IHBhbm5lciBub2RlIGFuZCBzYXZlIGl0IG9uIHRoZSBzb3VuZC5cbiAgICogQHBhcmFtICB7U291bmR9IHNvdW5kIFNwZWNpZmljIHNvdW5kIHRvIHNldHVwIHBhbm5pbmcgb24uXG4gICAqIEBwYXJhbSB7U3RyaW5nfSB0eXBlIFR5cGUgb2YgcGFubmVyIHRvIGNyZWF0ZTogJ3N0ZXJlbycgb3IgJ3NwYXRpYWwnLlxuICAgKi9cbiAgdmFyIHNldHVwUGFubmVyID0gZnVuY3Rpb24oc291bmQsIHR5cGUpIHtcbiAgICB0eXBlID0gdHlwZSB8fCAnc3BhdGlhbCc7XG5cbiAgICAvLyBDcmVhdGUgdGhlIG5ldyBwYW5uZXIgbm9kZS5cbiAgICBpZiAodHlwZSA9PT0gJ3NwYXRpYWwnKSB7XG4gICAgICBzb3VuZC5fcGFubmVyID0gSG93bGVyLmN0eC5jcmVhdGVQYW5uZXIoKTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZUlubmVyQW5nbGUgPSBzb3VuZC5fcGFubmVyQXR0ci5jb25lSW5uZXJBbmdsZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZU91dGVyQW5nbGUgPSBzb3VuZC5fcGFubmVyQXR0ci5jb25lT3V0ZXJBbmdsZTtcbiAgICAgIHNvdW5kLl9wYW5uZXIuY29uZU91dGVyR2FpbiA9IHNvdW5kLl9wYW5uZXJBdHRyLmNvbmVPdXRlckdhaW47XG4gICAgICBzb3VuZC5fcGFubmVyLmRpc3RhbmNlTW9kZWwgPSBzb3VuZC5fcGFubmVyQXR0ci5kaXN0YW5jZU1vZGVsO1xuICAgICAgc291bmQuX3Bhbm5lci5tYXhEaXN0YW5jZSA9IHNvdW5kLl9wYW5uZXJBdHRyLm1heERpc3RhbmNlO1xuICAgICAgc291bmQuX3Bhbm5lci5yZWZEaXN0YW5jZSA9IHNvdW5kLl9wYW5uZXJBdHRyLnJlZkRpc3RhbmNlO1xuICAgICAgc291bmQuX3Bhbm5lci5yb2xsb2ZmRmFjdG9yID0gc291bmQuX3Bhbm5lckF0dHIucm9sbG9mZkZhY3RvcjtcbiAgICAgIHNvdW5kLl9wYW5uZXIucGFubmluZ01vZGVsID0gc291bmQuX3Bhbm5lckF0dHIucGFubmluZ01vZGVsO1xuXG4gICAgICBpZiAodHlwZW9mIHNvdW5kLl9wYW5uZXIucG9zaXRpb25YICE9PSAndW5kZWZpbmVkJykge1xuICAgICAgICBzb3VuZC5fcGFubmVyLnBvc2l0aW9uWC5zZXRWYWx1ZUF0VGltZShzb3VuZC5fcG9zWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5wb3NpdGlvblkuc2V0VmFsdWVBdFRpbWUoc291bmQuX3Bvc1sxXSwgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIucG9zaXRpb25aLnNldFZhbHVlQXRUaW1lKHNvdW5kLl9wb3NbMl0sIEhvd2xlci5jdHguY3VycmVudFRpbWUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5zZXRQb3NpdGlvbihzb3VuZC5fcG9zWzBdLCBzb3VuZC5fcG9zWzFdLCBzb3VuZC5fcG9zWzJdKTtcbiAgICAgIH1cblxuICAgICAgaWYgKHR5cGVvZiBzb3VuZC5fcGFubmVyLm9yaWVudGF0aW9uWCAhPT0gJ3VuZGVmaW5lZCcpIHtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblguc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzBdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblkuc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzFdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgICAgc291bmQuX3Bhbm5lci5vcmllbnRhdGlvblouc2V0VmFsdWVBdFRpbWUoc291bmQuX29yaWVudGF0aW9uWzJdLCBIb3dsZXIuY3R4LmN1cnJlbnRUaW1lKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNvdW5kLl9wYW5uZXIuc2V0T3JpZW50YXRpb24oc291bmQuX29yaWVudGF0aW9uWzBdLCBzb3VuZC5fb3JpZW50YXRpb25bMV0sIHNvdW5kLl9vcmllbnRhdGlvblsyXSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHNvdW5kLl9wYW5uZXIgPSBIb3dsZXIuY3R4LmNyZWF0ZVN0ZXJlb1Bhbm5lcigpO1xuICAgICAgc291bmQuX3Bhbm5lci5wYW4uc2V0VmFsdWVBdFRpbWUoc291bmQuX3N0ZXJlbywgSG93bGVyLmN0eC5jdXJyZW50VGltZSk7XG4gICAgfVxuXG4gICAgc291bmQuX3Bhbm5lci5jb25uZWN0KHNvdW5kLl9ub2RlKTtcblxuICAgIC8vIFVwZGF0ZSB0aGUgY29ubmVjdGlvbnMuXG4gICAgaWYgKCFzb3VuZC5fcGF1c2VkKSB7XG4gICAgICBzb3VuZC5fcGFyZW50LnBhdXNlKHNvdW5kLl9pZCwgdHJ1ZSkucGxheShzb3VuZC5faWQsIHRydWUpO1xuICAgIH1cbiAgfTtcbn0pKCk7XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBsb2FkU2F2ZSwgcGVyc2lzdFNhdmUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNldFRvdWNoQ29udHJvbHMgfSBmcm9tICcuL3BsYXRmb3JtJztcbmltcG9ydCB7IFBsYXllckNvbnRyb2xsZXIgfSBmcm9tICcuL3BsYXllcic7XG5pbXBvcnQgeyBUeWNvb25TaW11bGF0aW9uIH0gZnJvbSAnLi9zaW11bGF0aW9uJztcbmltcG9ydCB7IEdhbWVTdGF0ZVNuYXBzaG90LCBTY3JlZW5TdGF0ZSwgVG9vbElkIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBHYW1lVUkgfSBmcm9tICcuL3VpJztcbmltcG9ydCB7IFF1YXJyeVdvcmxkIH0gZnJvbSAnLi93b3JsZCc7XG5cbmNvbnN0IGNhbnZhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50O1xuXG4vLyBUaHJlZS5qcyBSZW5kZXJlciBzZXR1cFxuY29uc3QgcmVuZGVyZXIgPSBuZXcgVEhSRUUuV2ViR0xSZW5kZXJlcih7IGNhbnZhcywgYW50aWFsaWFzOiB0cnVlLCBwb3dlclByZWZlcmVuY2U6ICdoaWdoLXBlcmZvcm1hbmNlJyB9KTtcbnJlbmRlcmVyLnNldFBpeGVsUmF0aW8oTWF0aC5taW4od2luZG93LmRldmljZVBpeGVsUmF0aW8gfHwgMSwgMikpO1xucmVuZGVyZXIub3V0cHV0Q29sb3JTcGFjZSA9IFRIUkVFLlNSR0JDb2xvclNwYWNlO1xucmVuZGVyZXIudG9uZU1hcHBpbmcgPSBUSFJFRS5BQ0VTRmlsbWljVG9uZU1hcHBpbmc7XG5yZW5kZXJlci50b25lTWFwcGluZ0V4cG9zdXJlID0gMS4wODtcbnJlbmRlcmVyLnNoYWRvd01hcC5lbmFibGVkID0gdHJ1ZTtcbnJlbmRlcmVyLnNoYWRvd01hcC50eXBlID0gVEhSRUUuUENGU2hhZG93TWFwO1xuXG5jb25zdCBzY2VuZSA9IG5ldyBUSFJFRS5TY2VuZSgpO1xuY29uc3QgY2FtZXJhID0gbmV3IFRIUkVFLlBlcnNwZWN0aXZlQ2FtZXJhKDY4LCB3aW5kb3cuaW5uZXJXaWR0aCAvIHdpbmRvdy5pbm5lckhlaWdodCwgMC4xLCAyNDApO1xuc2NlbmUuYWRkKGNhbWVyYSk7XG5cbmNvbnN0IGF1ZGlvID0gbmV3IEF1ZGlvTWFuYWdlcigpO1xuY29uc3Qgd29ybGQgPSBuZXcgUXVhcnJ5V29ybGQoc2NlbmUpO1xuY29uc3QgcGxheWVyID0gbmV3IFBsYXllckNvbnRyb2xsZXIoY2FtZXJhLCBjYW52YXMsIHdvcmxkLmxvYWRlcik7XG5cbmxldCBzY3JlZW5TdGF0ZTogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xubGV0IHBhdXNlZCA9IGZhbHNlO1xubGV0IG5lYXJSZWdpc3RlciA9IGZhbHNlO1xubGV0IGVsYXBzZWQgPSAwO1xuXG5sZXQgdWkhOiBHYW1lVUk7XG5cbmNvbnN0IHNpbSA9IG5ldyBUeWNvb25TaW11bGF0aW9uKHdvcmxkLCBhdWRpbywge1xuICBvbkNhc2hQb3B1cDogKGFtb3VudCwgZnJvbUF1dG8pID0+IHtcbiAgICB1aT8uc3Bhd25DYXNoUG9wdXAoYW1vdW50LCBmcm9tQXV0byk7XG4gIH0sXG4gIG9uUGl0Q29tcGxldGVkOiAodGllciwgYm9udXNDYXNoKSA9PiB7XG4gICAgcGxheWVyLmV4aXRQb2ludGVyTG9jaygpO1xuICAgIHNldFRvdWNoQ29udHJvbHMoZmFsc2UpO1xuICAgIHVpPy5zaG93U3RhZ2VDb21wbGV0ZSh0aWVyLCBib251c0Nhc2gpO1xuICB9LFxuICBvblN0YXRlQ2hhbmdlZDogKCkgPT4ge1xuICAgIHVpPy51cGRhdGVIdWQoKTtcbiAgfSxcbn0pO1xuXG5mdW5jdGlvbiBzZWxlY3RUb29sKHRvb2w6IFRvb2xJZCk6IHZvaWQge1xuICBzaW0uc2F2ZS5hY3RpdmVUb29sID0gdG9vbDtcbiAgcGxheWVyLnNldFRvb2wodG9vbCk7XG4gIGF1ZGlvLnBsYXkoJ2NsaWNrJywgMC4wNSk7XG4gIHVpLnVwZGF0ZUh1ZCgpO1xufVxuXG5mdW5jdGlvbiBjeWNsZVRvb2woZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICBjb25zdCBvcmRlcjogVG9vbElkW10gPSBbJ3Nob3ZlbCcsICd3aGVlbGJhcnJvdycsICdsYXVuY2hlciddO1xuICBjb25zdCBpZHggPSBvcmRlci5pbmRleE9mKHNpbS5zYXZlLmFjdGl2ZVRvb2wpO1xuICBjb25zdCBuZXh0ID0gb3JkZXJbKGlkeCArIGRlbHRhICsgb3JkZXIubGVuZ3RoKSAlIG9yZGVyLmxlbmd0aF07XG4gIHNlbGVjdFRvb2wobmV4dCk7XG59XG5cbmZ1bmN0aW9uIHRvZ2dsZUxlZGdlcihmb3JjZT86IGJvb2xlYW4pOiB2b2lkIHtcbiAgaWYgKHNjcmVlblN0YXRlICE9PSAncGxheWluZycpIHJldHVybjtcbiAgY29uc3QgbmV4dCA9IGZvcmNlICE9PSB1bmRlZmluZWQgPyBmb3JjZSA6ICF1aS5sZWRnZXJPcGVuO1xuICB1aS5zZXRMZWRnZXJPcGVuKG5leHQpO1xuICBpZiAobmV4dCkge1xuICAgIHBsYXllci5leGl0UG9pbnRlckxvY2soKTtcbiAgICBzZXRUb3VjaENvbnRyb2xzKGZhbHNlKTtcbiAgICBhdWRpby5wbGF5KCdjYXNoJywgMC4wNCk7XG4gIH0gZWxzZSB7XG4gICAgc2V0VG91Y2hDb250cm9scyh0cnVlLCAoZHgsIGR5KSA9PiBwbGF5ZXIubG9va0J5KGR4LCBkeSkpO1xuICAgIGF1ZGlvLnBsYXkoJ2NsaWNrJywgMC4wNCk7XG4gIH1cbiAgdWkudXBkYXRlSHVkKCk7XG59XG5cbmZ1bmN0aW9uIHBlcmZvcm1Ecm9wKCk6IGJvb2xlYW4ge1xuICBpZiAoc2NyZWVuU3RhdGUgIT09ICdwbGF5aW5nJyB8fCB1aS5sZWRnZXJPcGVuIHx8IHBhdXNlZCkgcmV0dXJuIGZhbHNlO1xuICBjb25zdCBkaXIgPSBwbGF5ZXIuZ2V0Rm9yd2FyZFZlY3RvcihuZXcgVEhSRUUuVmVjdG9yMygpKTtcbiAgY29uc3QgcmVzID0gc2ltLnRyaWdnZXJNYW51YWxEcm9wKHBsYXllci5wb3NpdGlvbiwgZGlyKTtcbiAgaWYgKHJlcy5maXJlZCkge1xuICAgIHBsYXllci50cmlnZ2VyVG9vbEFuaW1hdGlvbihNYXRoLm1pbigwLjQ1LCByZXMuY29vbGRvd24gKiAwLjgpKTtcbiAgICBpZiAobmF2aWdhdG9yLnZpYnJhdGUpIG5hdmlnYXRvci52aWJyYXRlKDEyKTtcbiAgICB1aS51cGRhdGVIdWQoKTtcbiAgfVxuICByZXR1cm4gcmVzLmZpcmVkO1xufVxuXG5mdW5jdGlvbiBzdGFydEdhbWUoKTogdm9pZCB7XG4gIGlmIChzY3JlZW5TdGF0ZSA9PT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gIGF1ZGlvLnVubG9jaygpO1xuICBhdWRpby5wbGF5KCdjbGljaycpO1xuICBzY3JlZW5TdGF0ZSA9ICdwbGF5aW5nJztcbiAgdWkuc2V0UGxheWluZyh0cnVlKTtcbiAgdWkudXBkYXRlSHVkKCk7XG4gIHBsYXllci5zZXRUb29sKHNpbS5zYXZlLmFjdGl2ZVRvb2wpO1xuICBwbGF5ZXIubW92ZVRvKDAsIDE2LjIsIDAsIC02LjUsIDApO1xuICBwbGF5ZXIucmVxdWVzdFBvaW50ZXJMb2NrKGNhbnZhcyk7XG4gIHNldFRvdWNoQ29udHJvbHModHJ1ZSwgKGR4LCBkeSkgPT4gcGxheWVyLmxvb2tCeShkeCwgZHkpKTtcbn1cblxudWkgPSBuZXcgR2FtZVVJKHNpbSwge1xuICBvblN0YXJ0OiBzdGFydEdhbWUsXG4gIG9uU2VsZWN0VG9vbDogc2VsZWN0VG9vbCxcbiAgb25Ub2dnbGVMZWRnZXI6IHRvZ2dsZUxlZGdlcixcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB7XG4gICAgYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSBhdWRpby50b2dnbGVNdXRlKCk7XG4gICAgdWkuc2V0TXV0ZWRTdGF0ZShtdXRlZCk7XG4gIH0sXG4gIG9uTmV4dFBpdFRpZXI6ICgpID0+IHtcbiAgICBzaW0uYWR2YW5jZVRvTmV4dFBpdFRpZXIoKTtcbiAgICBzZXRUb3VjaENvbnRyb2xzKHRydWUsIChkeCwgZHkpID0+IHBsYXllci5sb29rQnkoZHgsIGR5KSk7XG4gICAgcGxheWVyLnJlcXVlc3RQb2ludGVyTG9jayhjYW52YXMpO1xuICB9LFxuICBvbkJ1eUF1dG9tYXRpb246IChpZCkgPT4gc2ltLmJ1eUF1dG9tYXRpb24oaWQpLFxuICBvbkJ1eU1hdGVyaWFsOiAoaWQpID0+IHNpbS5idXlNYXRlcmlhbChpZCksXG4gIG9uQnV5VG9vbFVwZ3JhZGU6IChpZCkgPT4gc2ltLmJ1eVRvb2xVcGdyYWRlKGlkKSxcbiAgb25CdXlHZWFyVXBncmFkZTogKGlkKSA9PiBzaW0uYnV5R2VhclVwZ3JhZGUoaWQpLFxufSk7XG5cbi8vIEh5ZHJhdGUgc2F2ZSBkYXRhIGFzeW5jaHJvbm91c2x5IHdpdGhvdXQgYmxvY2tpbmcgdGl0bGUgc2NyZWVuXG5sb2FkU2F2ZSgpLnRoZW4oKGxvYWRlZCkgPT4ge1xuICBzaW0uYXBwbHlMb2FkZWRTYXZlKGxvYWRlZCk7XG4gIHBsYXllci5zZXRUb29sKHNpbS5zYXZlLmFjdGl2ZVRvb2wpO1xuICB1aS51cGRhdGVIdWQoKTtcbn0pO1xuXG5yZWdpc3RlckF1dG9TYXZlKCgpID0+IHNpbS5zYXZlKTtcblxuLy8gSW5wdXQgYmluZGluZ3MgZm9yIGdhbWVwbGF5IGFjdGlvbnNcbndpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgaWYgKHNjcmVlblN0YXRlID09PSAndGl0bGUnKSB7XG4gICAgaWYgKGUuY29kZSA9PT0gJ0VudGVyJyB8fCBlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHN0YXJ0R2FtZSgpO1xuICAgIH1cbiAgICByZXR1cm47XG4gIH1cblxuICBpZiAoZS5jb2RlID09PSAnS2V5RScgfHwgZS5jb2RlID09PSAnVGFiJykge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB0b2dnbGVMZWRnZXIoKTtcbiAgICByZXR1cm47XG4gIH1cbiAgaWYgKGUuY29kZSA9PT0gJ0VzY2FwZScgJiYgdWkubGVkZ2VyT3Blbikge1xuICAgIHRvZ2dsZUxlZGdlcihmYWxzZSk7XG4gICAgcmV0dXJuO1xuICB9XG4gIGlmIChlLmNvZGUgPT09ICdLZXlNJykge1xuICAgIGF1ZGlvLnVubG9jaygpO1xuICAgIHVpLnNldE11dGVkU3RhdGUoYXVkaW8udG9nZ2xlTXV0ZSgpKTtcbiAgICByZXR1cm47XG4gIH1cblxuICBpZiAodWkubGVkZ2VyT3BlbikgcmV0dXJuO1xuXG4gIGlmIChlLmNvZGUgPT09ICdEaWdpdDEnKSBzZWxlY3RUb29sKCdzaG92ZWwnKTtcbiAgZWxzZSBpZiAoZS5jb2RlID09PSAnRGlnaXQyJykgc2VsZWN0VG9vbCgnd2hlZWxiYXJyb3cnKTtcbiAgZWxzZSBpZiAoZS5jb2RlID09PSAnRGlnaXQzJykgc2VsZWN0VG9vbCgnbGF1bmNoZXInKTtcbiAgZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5UScpIGN5Y2xlVG9vbCgxKTtcbiAgZWxzZSBpZiAoZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIHBlcmZvcm1Ecm9wKCk7XG4gIH1cbn0pO1xuXG53aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignd2hlZWwnLCAoZSkgPT4ge1xuICBpZiAoc2NyZWVuU3RhdGUgIT09ICdwbGF5aW5nJyB8fCB1aS5sZWRnZXJPcGVuKSByZXR1cm47XG4gIGN5Y2xlVG9vbChlLmRlbHRhWSA+IDAgPyAxIDogLTEpO1xufSk7XG5cbmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gIGlmIChzY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnIHx8IHVpLmxlZGdlck9wZW4pIHJldHVybjtcbiAgYXVkaW8udW5sb2NrKCk7XG4gIGlmIChlLmJ1dHRvbiA9PT0gMCkge1xuICAgIGlmICghcGxheWVyLmlzUG9pbnRlckxvY2tlZCAmJiBlLnBvaW50ZXJUeXBlID09PSAnbW91c2UnKSB7XG4gICAgICBwbGF5ZXIucmVxdWVzdFBvaW50ZXJMb2NrKGNhbnZhcyk7XG4gICAgfVxuICAgIC8vIElmIGNsaWNraW5nIHdoaWxlIGRpcmVjdGx5IGZhY2luZyB0aGUgY2FzaCByZWdpc3Rlciwgb3BlbiBsZWRnZXI7IG90aGVyd2lzZSBkcm9wIVxuICAgIGlmIChuZWFyUmVnaXN0ZXIgJiYgTWF0aC5oeXBvdChwbGF5ZXIucG9zaXRpb24ueCAtIHdvcmxkLmRlc2tQb3NpdGlvbi54LCBwbGF5ZXIucG9zaXRpb24ueiAtIHdvcmxkLmRlc2tQb3NpdGlvbi56KSA8IDQuMikge1xuICAgICAgdG9nZ2xlTGVkZ2VyKHRydWUpO1xuICAgIH0gZWxzZSB7XG4gICAgICBwZXJmb3JtRHJvcCgpO1xuICAgIH1cbiAgfVxufSk7XG5cbi8vIFJlc3BvbnNpdmUgcmVzaXplICYgV2ViR0wgY29udGV4dCByZWNvdmVyeVxuZnVuY3Rpb24gaGFuZGxlUmVzaXplKCk6IHZvaWQge1xuICBjb25zdCB3ID0gd2luZG93LmlubmVyV2lkdGg7XG4gIGNvbnN0IGggPSB3aW5kb3cuaW5uZXJIZWlnaHQ7XG4gIGNhbWVyYS5hc3BlY3QgPSB3IC8gTWF0aC5tYXgoMSwgaCk7XG4gIGNhbWVyYS51cGRhdGVQcm9qZWN0aW9uTWF0cml4KCk7XG4gIHJlbmRlcmVyLnNldFNpemUodywgaCwgZmFsc2UpO1xufVxud2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIGhhbmRsZVJlc2l6ZSk7XG5oYW5kbGVSZXNpemUoKTtcblxuY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIHBhdXNlZCA9IHRydWU7XG59KTtcbmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRyZXN0b3JlZCcsICgpID0+IHtcbiAgcGF1c2VkID0gZmFsc2U7XG59KTtcblxuLy8gRml4ZWQtc3RlcCBzaW11bGF0aW9uICYgc3RhdGUgaGFuZGxlXG5jb25zdCBGSVhFRF9EVCA9IDEgLyA2MDtcbmxldCBodWRTeW5jVGltZXIgPSAwO1xuXG5mdW5jdGlvbiBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgcmV0dXJuIHtcbiAgICBzY3JlZW46IHNjcmVlblN0YXRlLFxuICAgIHNjb3JlOiBzaW0uc2F2ZS50b3RhbEVhcm5lZCxcbiAgICBjYXNoOiBzaW0uc2F2ZS5jYXNoLFxuICAgIHBpdEZpbGw6IE51bWJlcihzaW0uc2F2ZS5waXRGaWxsLnRvRml4ZWQoMSkpLFxuICAgIHBpdENhcGFjaXR5OiBzaW0uc2F2ZS5waXRDYXBhY2l0eSxcbiAgICBmaWxsUGVyY2VudDogTnVtYmVyKHNpbS5nZXRGaWxsUGVyY2VudCgpLnRvRml4ZWQoMikpLFxuICAgIHBpdFRpZXI6IHNpbS5zYXZlLnBpdFRpZXIsXG4gICAgaXRlbXNEcm9wcGVkOiBzaW0uc2F2ZS5pdGVtc0Ryb3BwZWQsXG4gICAgYWN0aXZlVG9vbDogc2ltLnNhdmUuYWN0aXZlVG9vbCxcbiAgICB3ZWF0aGVyOiBzaW0ud2VhdGhlcixcbiAgICByYWluU2xvd2Rvd25QY3Q6IHNpbS5nZXRSYWluU2xvd2Rvd25QY3QoKSxcbiAgICBsZWRnZXJPcGVuOiB1aS5sZWRnZXJPcGVuLFxuICAgIG5lYXJSZWdpc3RlcixcbiAgICBhdXRvQ2FzaFBlclNlYzogTnVtYmVyKHNpbS5nZXRBdXRvQ2FzaFBlclNlYygpLnRvRml4ZWQoMikpLFxuICAgIGxpdmVzOiAxLFxuICAgIHBsYXllcjoge1xuICAgICAgeDogTnVtYmVyKHBsYXllci5wb3NpdGlvbi54LnRvRml4ZWQoMikpLFxuICAgICAgeTogTnVtYmVyKHBsYXllci5wb3NpdGlvbi55LnRvRml4ZWQoMikpLFxuICAgICAgejogTnVtYmVyKHBsYXllci5wb3NpdGlvbi56LnRvRml4ZWQoMikpLFxuICAgICAgeWF3OiBOdW1iZXIocGxheWVyLnlhdy50b0ZpeGVkKDMpKSxcbiAgICAgIHBpdGNoOiBOdW1iZXIocGxheWVyLnBpdGNoLnRvRml4ZWQoMykpLFxuICAgIH0sXG4gIH07XG59XG5cbmZ1bmN0aW9uIHN0ZXBHYW1lKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgZWxhcHNlZCArPSBkdDtcblxuICBpZiAoc2NyZWVuU3RhdGUgPT09ICd0aXRsZScpIHtcbiAgICAvLyBTY2VuaWMgc2xvdyBvcmJpdCBhcm91bmQgdGhlIHN1bmxpdCBwaXQgcmltIGJlaGluZCB0aGUgdGl0bGUgc2NyZWVuXG4gICAgY29uc3QgYW5nID0gZWxhcHNlZCAqIDAuMTQgKyBNYXRoLlBJICogMC40NTtcbiAgICBjYW1lcmEucG9zaXRpb24uc2V0KE1hdGguY29zKGFuZykgKiAyMC41LCA4LjIsIE1hdGguc2luKGFuZykgKiAyMC41KTtcbiAgICBjYW1lcmEubG9va0F0KDAsIC00LjUsIDApO1xuICAgIHdvcmxkLnVwZGF0ZShkdCwgZWxhcHNlZCwgc2ltLnNhdmUucGl0RmlsbCAvIE1hdGgubWF4KDEsIHNpbS5zYXZlLnBpdENhcGFjaXR5KSwgZmFsc2UpO1xuICAgIHJldHVybjtcbiAgfVxuXG4gIGNvbnN0IGNhbkNvbnRyb2wgPSBzY3JlZW5TdGF0ZSA9PT0gJ3BsYXlpbmcnICYmICF1aS5sZWRnZXJPcGVuICYmICFzaW0ucGl0Q29tcGxldGVkUGVuZGluZztcbiAgcGxheWVyLnVwZGF0ZShkdCwgY2FuQ29udHJvbCwgc2ltLndlYXRoZXIgPT09ICdyYWluJyk7XG5cbiAgLy8gSGFyZHdhcmUgZ2FtZXBhZCBkcm9wIC8gbGVkZ2VyIGJ1dHRvbnNcbiAgaWYgKGNhbkNvbnRyb2wgJiYgbmF2aWdhdG9yLmdldEdhbWVwYWRzKSB7XG4gICAgY29uc3QgcGFkID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzKClbMF07XG4gICAgaWYgKHBhZCAmJiBwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCkge1xuICAgICAgcGVyZm9ybURyb3AoKTtcbiAgICB9XG4gIH1cblxuICBzaW0uc3RlcChkdCwgIXBhdXNlZCk7XG4gIHdvcmxkLnVwZGF0ZShcbiAgICBkdCxcbiAgICBlbGFwc2VkLFxuICAgIHNpbS5zYXZlLnBpdEZpbGwgLyBNYXRoLm1heCgxLCBzaW0uc2F2ZS5waXRDYXBhY2l0eSksXG4gICAgc2ltLndlYXRoZXIgPT09ICdyYWluJ1xuICApO1xuICBhdWRpby51cGRhdGUoZHQpO1xuXG4gIG5lYXJSZWdpc3RlciA9IHBsYXllci5pc0xvb2tpbmdBdFJlZ2lzdGVyKHdvcmxkLnJlZ2lzdGVySW50ZXJhY3RNZXNoZXMsIHdvcmxkLmRlc2tQb3NpdGlvbik7XG4gIHVpLnNldFJlZ2lzdGVyUHJvbXB0VmlzaWJsZShuZWFyUmVnaXN0ZXIpO1xuXG4gIGh1ZFN5bmNUaW1lciArPSBkdDtcbiAgaWYgKGh1ZFN5bmNUaW1lciA+PSAwLjEyKSB7XG4gICAgaHVkU3luY1RpbWVyID0gMDtcbiAgICB1aS51cGRhdGVIdWQoKTtcbiAgfVxufVxuXG4vLyBFeHBvc2UgdHlwZWQgd2luZG93LmdhbWUgaGFuZGxlIGZvciBkZXRlcm1pbmlzdGljIHRlc3RpbmcgJiBkZWJ1Z2dpbmdcbmNvbnN0IGdhbWVIYW5kbGUgPSB7XG4gIGdldCBzdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIGdldFN0YXRlU25hcHNob3QoKTtcbiAgfSxcbiAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzIC8gRklYRURfRFQpKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIHN0ZXBHYW1lKEZJWEVEX0RUKTtcbiAgICB9XG4gICAgdWkudXBkYXRlSHVkKCk7XG4gIH0sXG4gIHBhdXNlKCk6IHZvaWQge1xuICAgIHBhdXNlZCA9IHRydWU7XG4gIH0sXG4gIHJlc3VtZSgpOiB2b2lkIHtcbiAgICBwYXVzZWQgPSBmYWxzZTtcbiAgfSxcbiAgdHJpZ2dlclJhaW4oZHVyYXRpb25TZWMgPSAyNik6IHZvaWQge1xuICAgIHNpbS50cmlnZ2VyUmFpbihkdXJhdGlvblNlYyk7XG4gICAgdWkudXBkYXRlSHVkKCk7XG4gIH0sXG4gIGNsZWFyV2VhdGhlcigpOiB2b2lkIHtcbiAgICBzaW0uY2xlYXJXZWF0aGVyKCk7XG4gICAgdWkudXBkYXRlSHVkKCk7XG4gIH0sXG4gIGFkZENhc2goYW1vdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBzaW0uc2F2ZS5jYXNoICs9IGFtb3VudDtcbiAgICBzaW0uc2F2ZS50b3RhbEVhcm5lZCArPSBhbW91bnQ7XG4gICAgcGVyc2lzdFNhdmUoc2ltLnNhdmUpO1xuICAgIHVpLnVwZGF0ZUh1ZCgpO1xuICB9LFxuICBvcGVuTGVkZ2VyKG9wZW46IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0b2dnbGVMZWRnZXIob3Blbik7XG4gIH0sXG4gIGRyb3BOb3coKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHBlcmZvcm1Ecm9wKCk7XG4gIH0sXG4gIG1vdmVUb1JlZ2lzdGVyKCk6IHZvaWQge1xuICAgIHBsYXllci5tb3ZlVG8oNC4yLCAxNy41LCB3b3JsZC5kZXNrUG9zaXRpb24ueCwgMS4yNSwgd29ybGQuZGVza1Bvc2l0aW9uLnopO1xuICB9LFxuICBtb3ZlVG9QaXRFZGdlKCk6IHZvaWQge1xuICAgIHBsYXllci5tb3ZlVG8oMCwgMTUuMiwgMCwgLTguNSwgMCk7XG4gIH0sXG59O1xud2luZG93LmdhbWUgPSBnYW1lSGFuZGxlO1xuXG4vLyBNYWluIEFuaW1hdGlvbiBMb29wIHVzaW5nIFRIUkVFLlRpbWVyXG5jb25zdCB0aW1lciA9IG5ldyBUSFJFRS5UaW1lcigpO1xuZnVuY3Rpb24gYW5pbWF0ZSh0aW1lPzogbnVtYmVyKTogdm9pZCB7XG4gIHJlcXVlc3RBbmltYXRpb25GcmFtZShhbmltYXRlKTtcbiAgdGltZXIudXBkYXRlKHRpbWUpO1xuICBjb25zdCBkdCA9IE1hdGgubWluKHRpbWVyLmdldERlbHRhKCksIDAuMDUpO1xuICBpZiAoIXBhdXNlZCkge1xuICAgIHN0ZXBHYW1lKGR0KTtcbiAgfVxuICByZW5kZXJlci5yZW5kZXIoc2NlbmUsIGNhbWVyYSk7XG59XG5yZXF1ZXN0QW5pbWF0aW9uRnJhbWUoYW5pbWF0ZSk7XG4iLCAiaW1wb3J0IHsgSG93bCwgSG93bGVyIH0gZnJvbSAnaG93bGVyJztcblxudHlwZSBTZnhLZXkgPVxuICB8ICdpbXBhY3RfaGVhdnknXG4gIHwgJ2ltcGFjdF9yb2NrJ1xuICB8ICdpbXBhY3RfbWV0YWwnXG4gIHwgJ3Nob3ZlbCdcbiAgfCAnd2hlZWxiYXJyb3cnXG4gIHwgJ2xhdW5jaGVyJ1xuICB8ICdjYXNoJ1xuICB8ICd1cGdyYWRlJ1xuICB8ICdjbGljayc7XG5cbmV4cG9ydCBjbGFzcyBBdWRpb01hbmFnZXIge1xuICBwcml2YXRlIGJnbTogSG93bCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHJhaW5Mb29wOiBIb3dsIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2Z4OiBQYXJ0aWFsPFJlY29yZDxTZnhLZXksIEhvd2w+PiA9IHt9O1xuICBwcml2YXRlIHVubG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgbXV0ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSByYWluVGFyZ2V0Vm9sID0gMDtcbiAgcHJpdmF0ZSByYWluQ3VycmVudFZvbCA9IDA7XG4gIHByaXZhdGUgbGFzdEltcGFjdFRpbWUgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIC8vIExhenktaW5pdCBIb3dscyBhZnRlciBmaXJzdCB1c2VyIGdlc3R1cmUgc28gYXV0b3BsYXkgcG9saWNpZXMgbmV2ZXIgY29tcGxhaW4uXG4gIH1cblxuICBwdWJsaWMgdW5sb2NrKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnVubG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy51bmxvY2tlZCA9IHRydWU7XG5cbiAgICB0aGlzLmJnbSA9IG5ldyBIb3dsKHtcbiAgICAgIHNyYzogWydhc3NldHMvYXVkaW8vYmdtX3F1YXJyeS5tcDMnXSxcbiAgICAgIGxvb3A6IHRydWUsXG4gICAgICB2b2x1bWU6IDAuMjgsXG4gICAgfSk7XG4gICAgdGhpcy5yYWluTG9vcCA9IG5ldyBIb3dsKHtcbiAgICAgIHNyYzogWydhc3NldHMvYXVkaW8vc2Z4X3JhaW5fbG9vcC53YXYnXSxcbiAgICAgIGxvb3A6IHRydWUsXG4gICAgICB2b2x1bWU6IDAuMCxcbiAgICB9KTtcblxuICAgIGNvbnN0IG1hcDogUmVjb3JkPFNmeEtleSwgeyBzcmM6IHN0cmluZzsgdm9sOiBudW1iZXIgfT4gPSB7XG4gICAgICBpbXBhY3RfaGVhdnk6IHsgc3JjOiAnYXNzZXRzL2F1ZGlvL3NmeF9pbXBhY3RfaGVhdnkud2F2Jywgdm9sOiAwLjU1IH0sXG4gICAgICBpbXBhY3Rfcm9jazogeyBzcmM6ICdhc3NldHMvYXVkaW8vc2Z4X2ltcGFjdF9yb2NrLndhdicsIHZvbDogMC40MiB9LFxuICAgICAgaW1wYWN0X21ldGFsOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9zZnhfaW1wYWN0X21ldGFsLndhdicsIHZvbDogMC40OCB9LFxuICAgICAgc2hvdmVsOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9zZnhfc2hvdmVsLndhdicsIHZvbDogMC40NSB9LFxuICAgICAgd2hlZWxiYXJyb3c6IHsgc3JjOiAnYXNzZXRzL2F1ZGlvL3NmeF93aGVlbGJhcnJvdy53YXYnLCB2b2w6IDAuNTUgfSxcbiAgICAgIGxhdW5jaGVyOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9zZnhfbGF1bmNoZXIud2F2Jywgdm9sOiAwLjUyIH0sXG4gICAgICBjYXNoOiB7IHNyYzogJ2Fzc2V0cy9hdWRpby9zZnhfY2FzaC53YXYnLCB2b2w6IDAuNDQgfSxcbiAgICAgIHVwZ3JhZGU6IHsgc3JjOiAnYXNzZXRzL2F1ZGlvL3NmeF91cGdyYWRlLndhdicsIHZvbDogMC41NSB9LFxuICAgICAgY2xpY2s6IHsgc3JjOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLCB2b2w6IDAuMzUgfSxcbiAgICB9O1xuXG4gICAgZm9yIChjb25zdCBbaywgY2ZnXSBvZiBPYmplY3QuZW50cmllcyhtYXApIGFzIFtTZnhLZXksIHsgc3JjOiBzdHJpbmc7IHZvbDogbnVtYmVyIH1dW10pIHtcbiAgICAgIHRoaXMuc2Z4W2tdID0gbmV3IEhvd2woeyBzcmM6IFtjZmcuc3JjXSwgdm9sdW1lOiBjZmcudm9sIH0pO1xuICAgIH1cblxuICAgIEhvd2xlci5tdXRlKHRoaXMubXV0ZWQpO1xuICAgIHRoaXMuYmdtLnBsYXkoKTtcbiAgICB0aGlzLnJhaW5Mb29wLnBsYXkoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm11dGVkO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tdXRlZCA9ICF0aGlzLm11dGVkO1xuICAgIEhvd2xlci5tdXRlKHRoaXMubXV0ZWQpO1xuICAgIHJldHVybiB0aGlzLm11dGVkO1xuICB9XG5cbiAgcHVibGljIHBsYXkoa2V5OiBTZnhLZXksIHJhdGVKaXR0ZXIgPSAwLjA4LCB2b2x1bWVTY2FsZSA9IDEuMCk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZCB8fCB0aGlzLm11dGVkKSByZXR1cm47XG4gICAgY29uc3QgaG93bCA9IHRoaXMuc2Z4W2tleV07XG4gICAgaWYgKCFob3dsKSByZXR1cm47XG5cbiAgICAvLyBSYXRlLWxpbWl0IHJhcGlkIGltcGFjdCBzb3VuZHMgc28gY29udmV5b3IgYXZhbGFuY2hlcyBzb3VuZCBwdW5jaHksIG5vdCBtdWRkeVxuICAgIGlmIChrZXkgPT09ICdpbXBhY3RfaGVhdnknIHx8IGtleSA9PT0gJ2ltcGFjdF9yb2NrJyB8fCBrZXkgPT09ICdpbXBhY3RfbWV0YWwnKSB7XG4gICAgICBjb25zdCBub3cgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICAgIGlmIChub3cgLSB0aGlzLmxhc3RJbXBhY3RUaW1lIDwgNTUpIHJldHVybjtcbiAgICAgIHRoaXMubGFzdEltcGFjdFRpbWUgPSBub3c7XG4gICAgfVxuXG4gICAgY29uc3QgaWQgPSBob3dsLnBsYXkoKTtcbiAgICBjb25zdCByYXRlID0gMSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogcmF0ZUppdHRlcjtcbiAgICBob3dsLnJhdGUocmF0ZSwgaWQpO1xuICAgIGlmICh2b2x1bWVTY2FsZSAhPT0gMS4wKSB7XG4gICAgICBob3dsLnZvbHVtZShNYXRoLm1pbigxLCBob3dsLnZvbHVtZSgpICogdm9sdW1lU2NhbGUpLCBpZCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldFJhaW5JbnRlbnNpdHkoaW50ZW5zaXR5OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnJhaW5UYXJnZXRWb2wgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBpbnRlbnNpdHkpKSAqIDAuNDI7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQgfHwgIXRoaXMucmFpbkxvb3ApIHJldHVybjtcbiAgICBjb25zdCBkaWZmID0gdGhpcy5yYWluVGFyZ2V0Vm9sIC0gdGhpcy5yYWluQ3VycmVudFZvbDtcbiAgICBpZiAoTWF0aC5hYnMoZGlmZikgPiAwLjAwMikge1xuICAgICAgdGhpcy5yYWluQ3VycmVudFZvbCArPSBkaWZmICogTWF0aC5taW4oMSwgZHQgKiAyLjUpO1xuICAgICAgdGhpcy5yYWluTG9vcC52b2x1bWUodGhpcy5yYWluQ3VycmVudFZvbCk7XG4gICAgfVxuICB9XG59XG4iLCAiZXhwb3J0IHR5cGUgVG9vbElkID0gJ3Nob3ZlbCcgfCAnd2hlZWxiYXJyb3cnIHwgJ2xhdW5jaGVyJztcbmV4cG9ydCB0eXBlIExlZGdlclRhYiA9ICdhdXRvbWF0aW9uJyB8ICdtYXRlcmlhbHMnIHwgJ3Rvb2xzJztcbmV4cG9ydCB0eXBlIFdlYXRoZXJLaW5kID0gJ2NsZWFyJyB8ICdyYWluJztcbmV4cG9ydCB0eXBlIFNjcmVlblN0YXRlID0gJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3Zlcic7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTWF0ZXJpYWxEZWYge1xuICBpZDogc3RyaW5nO1xuICBuYW1lOiBzdHJpbmc7XG4gIGRlc2NyaXB0aW9uOiBzdHJpbmc7XG4gIGNvc3Q6IG51bWJlcjtcbiAgY2FzaFZhbHVlOiBudW1iZXI7XG4gIGZpbGxBbW91bnQ6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgc2hhcGU6ICdjbG9kJyB8ICdncmF2ZWwnIHwgJ3JvY2snIHwgJ2dpcmRlcicgfCAnc2xhYicgfCAnb3JlJztcbiAgc2NhbGU6IG51bWJlcjtcbiAgc291bmRUeXBlOiAncm9jaycgfCAnaGVhdnknIHwgJ21ldGFsJztcbn1cblxuZXhwb3J0IGludGVyZmFjZSBBdXRvbWF0aW9uRGVmIHtcbiAgaWQ6IHN0cmluZztcbiAgbmFtZTogc3RyaW5nO1xuICBkZXNjcmlwdGlvbjogc3RyaW5nO1xuICBiYXNlQ29zdDogbnVtYmVyO1xuICBjb3N0U2NhbGU6IG51bWJlcjtcbiAgbWF4TGV2ZWw6IG51bWJlcjtcbiAgYmFzZURyb3BzUGVyU2VjOiBudW1iZXI7XG4gIHZhbHVlTXVsdGlwbGllcjogbnVtYmVyO1xuICBiYXlJbmRleDogbnVtYmVyOyAvLyAwLi41IGFyb3VuZCB0aGUgcGl0IHJpbVxuICBhY2NlbnRDb2xvcjogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFRvb2xVcGdyYWRlRGVmIHtcbiAgaWQ6IFRvb2xJZDtcbiAgbmFtZTogc3RyaW5nO1xuICB0aWVyTmFtZXM6IHN0cmluZ1tdO1xuICBkZXNjcmlwdGlvbjogc3RyaW5nO1xuICBiYXNlQ29zdDogbnVtYmVyO1xuICBjb3N0U2NhbGU6IG51bWJlcjtcbiAgbWF4TGV2ZWw6IG51bWJlcjtcbiAgYmFzZUNvb2xkb3duOiBudW1iZXI7XG4gIGJhc2VCYXRjaENvdW50OiBudW1iZXI7XG4gIGJhc2VTcGVlZDogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdlYXJVcGdyYWRlRGVmIHtcbiAgaWQ6ICdyYWluR2VhcicgfCAndmFsdWVCb29zdCc7XG4gIG5hbWU6IHN0cmluZztcbiAgZGVzY3JpcHRpb246IHN0cmluZztcbiAgYmFzZUNvc3Q6IG51bWJlcjtcbiAgY29zdFNjYWxlOiBudW1iZXI7XG4gIG1heExldmVsOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2F2ZURhdGEge1xuICBzY2hlbWFWZXJzaW9uOiBudW1iZXI7XG4gIGNhc2g6IG51bWJlcjtcbiAgdG90YWxFYXJuZWQ6IG51bWJlcjtcbiAgcGl0VGllcjogbnVtYmVyO1xuICBwaXRGaWxsOiBudW1iZXI7XG4gIHBpdENhcGFjaXR5OiBudW1iZXI7XG4gIGl0ZW1zRHJvcHBlZDogbnVtYmVyO1xuICB1bmxvY2tlZE1hdGVyaWFsczogc3RyaW5nW107XG4gIGF1dG9tYXRpb25MZXZlbHM6IFJlY29yZDxzdHJpbmcsIG51bWJlcj47XG4gIHRvb2xMZXZlbHM6IFJlY29yZDxUb29sSWQsIG51bWJlcj47XG4gIGdlYXJMZXZlbHM6IFJlY29yZDwncmFpbkdlYXInIHwgJ3ZhbHVlQm9vc3QnLCBudW1iZXI+O1xuICBhY3RpdmVUb29sOiBUb29sSWQ7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgRmFsbGluZ0l0ZW0ge1xuICBpZDogbnVtYmVyO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgejogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICB2ejogbnVtYmVyO1xuICByeDogbnVtYmVyO1xuICByeTogbnVtYmVyO1xuICByejogbnVtYmVyO1xuICB2cng6IG51bWJlcjtcbiAgdnJ5OiBudW1iZXI7XG4gIHZyejogbnVtYmVyO1xuICBtYXRlcmlhbDogTWF0ZXJpYWxEZWY7XG4gIGNhc2hNdWx0aXBsaWVyOiBudW1iZXI7XG4gIGZyb21BdXRvOiBib29sZWFuO1xuICBtZXNoSW5kZXg6IG51bWJlcjtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gIHNjcmVlbjogU2NyZWVuU3RhdGU7XG4gIHNjb3JlOiBudW1iZXI7XG4gIGNhc2g6IG51bWJlcjtcbiAgcGl0RmlsbDogbnVtYmVyO1xuICBwaXRDYXBhY2l0eTogbnVtYmVyO1xuICBmaWxsUGVyY2VudDogbnVtYmVyO1xuICBwaXRUaWVyOiBudW1iZXI7XG4gIGl0ZW1zRHJvcHBlZDogbnVtYmVyO1xuICBhY3RpdmVUb29sOiBUb29sSWQ7XG4gIHdlYXRoZXI6IFdlYXRoZXJLaW5kO1xuICByYWluU2xvd2Rvd25QY3Q6IG51bWJlcjtcbiAgbGVkZ2VyT3BlbjogYm9vbGVhbjtcbiAgbmVhclJlZ2lzdGVyOiBib29sZWFuO1xuICBhdXRvQ2FzaFBlclNlYzogbnVtYmVyO1xuICBsaXZlczogbnVtYmVyO1xuICBwbGF5ZXI6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHo6IG51bWJlcjsgeWF3OiBudW1iZXI7IHBpdGNoOiBudW1iZXIgfTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBHYW1lSGFuZGxlIHtcbiAgc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90O1xuICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZDtcbiAgcGF1c2UoKTogdm9pZDtcbiAgcmVzdW1lKCk6IHZvaWQ7XG4gIHRyaWdnZXJSYWluKGR1cmF0aW9uU2VjPzogbnVtYmVyKTogdm9pZDtcbiAgY2xlYXJXZWF0aGVyKCk6IHZvaWQ7XG4gIGFkZENhc2goYW1vdW50OiBudW1iZXIpOiB2b2lkO1xuICBvcGVuTGVkZ2VyKG9wZW46IGJvb2xlYW4pOiB2b2lkO1xuICBkcm9wTm93KCk6IGJvb2xlYW47XG4gIG1vdmVUb1JlZ2lzdGVyKCk6IHZvaWQ7XG4gIG1vdmVUb1BpdEVkZ2UoKTogdm9pZDtcbn1cblxuZGVjbGFyZSBnbG9iYWwge1xuICBpbnRlcmZhY2UgV2luZG93IHtcbiAgICBnYW1lPzogR2FtZUhhbmRsZTtcbiAgICBwaWxsb3dmb3J0Pzoge1xuICAgICAgc3RvcmFnZT86IHtcbiAgICAgICAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICAgICAgICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgICAgICAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgICAgICAgb25BdXRvU2F2ZT86IChcbiAgICAgICAgICBjYWxsYmFjazogKHJlYXNvbjogc3RyaW5nKSA9PiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHZvaWQsXG4gICAgICAgICAgb3B0aW9ucz86IHsgaW50ZXJ2YWxNcz86IG51bWJlcjsga2V5Pzogc3RyaW5nIH1cbiAgICAgICAgKSA9PiAoKSA9PiB2b2lkO1xuICAgICAgfTtcbiAgICAgIGdhbWVwYWQ/OiB7XG4gICAgICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IG51bGwpOiB2b2lkO1xuICAgICAgfTtcbiAgICB9O1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBNQVRFUklBTFM6IE1hdGVyaWFsRGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ3RvcHNvaWwnLFxuICAgIG5hbWU6ICdUb3Bzb2lsICYgQ2xheScsXG4gICAgZGVzY3JpcHRpb246ICdCYXNpYyBxdWFycnkgZGlydCBjbG9kcy4gQ2hlYXAsIGFidW5kYW50LCBhbmQgZWFzeSB0byBzaG92ZWwuJyxcbiAgICBjb3N0OiAwLFxuICAgIGNhc2hWYWx1ZTogMyxcbiAgICBmaWxsQW1vdW50OiAxLjAsXG4gICAgY29sb3I6IDB4N2I1MjMwLFxuICAgIHNoYXBlOiAnY2xvZCcsXG4gICAgc2NhbGU6IDAuNDIsXG4gICAgc291bmRUeXBlOiAncm9jaycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2dyYXZlbCcsXG4gICAgbmFtZTogJ0NydXNoZWQgR3JhdmVsJyxcbiAgICBkZXNjcmlwdGlvbjogJ0RlbnNlIGFnZ3JlZ2F0ZSBncmF2ZWwgZGVsaXZlcmllcy4gUGFja3MgZG93biBmYXN0IGZvciBoaWdoZXIgcGF5b3V0cy4nLFxuICAgIGNvc3Q6IDQ1LFxuICAgIGNhc2hWYWx1ZTogNyxcbiAgICBmaWxsQW1vdW50OiAxLjgsXG4gICAgY29sb3I6IDB4OGI5Mjk5LFxuICAgIHNoYXBlOiAnZ3JhdmVsJyxcbiAgICBzY2FsZTogMC40OCxcbiAgICBzb3VuZFR5cGU6ICdyb2NrJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGltZXN0b25lJyxcbiAgICBuYW1lOiAnUXVhcnJ5IExpbWVzdG9uZScsXG4gICAgZGVzY3JpcHRpb246ICdDaHVua3kgcGFsZSBxdWFycnkgYm91bGRlcnMgdGhhdCB0aHVkIGRlZXAgaW50byB0aGUgcGl0IGZsb29yLicsXG4gICAgY29zdDogMTQwLFxuICAgIGNhc2hWYWx1ZTogMTYsXG4gICAgZmlsbEFtb3VudDogMy4yLFxuICAgIGNvbG9yOiAweGQxYzRhOCxcbiAgICBzaGFwZTogJ3JvY2snLFxuICAgIHNjYWxlOiAwLjYyLFxuICAgIHNvdW5kVHlwZTogJ2hlYXZ5JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnc2NyYXBfaXJvbicsXG4gICAgbmFtZTogJ1NjcmFwIElyb24gJiBHaXJkZXJzJyxcbiAgICBkZXNjcmlwdGlvbjogJ1J1c3R5IHN0ZWVsIEktYmVhbXMgYW5kIGhlYXZ5IHNhbHZhZ2Ugc2NyYXAgd2l0aCBtZXRhbGxpYyBjbGFuZ3MuJyxcbiAgICBjb3N0OiAzMjAsXG4gICAgY2FzaFZhbHVlOiAzNCxcbiAgICBmaWxsQW1vdW50OiA1LjUsXG4gICAgY29sb3I6IDB4OGE0YjMyLFxuICAgIHNoYXBlOiAnZ2lyZGVyJyxcbiAgICBzY2FsZTogMC43MixcbiAgICBzb3VuZFR5cGU6ICdtZXRhbCcsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NvbmNyZXRlJyxcbiAgICBuYW1lOiAnQ29uY3JldGUgUnViYmxlJyxcbiAgICBkZXNjcmlwdGlvbjogJ0RlbW9saXRpb24gc2xhYnMgYW5kIGJyb2tlbiBoaWdod2F5IGJsb2NrcyBmb3IgaHVnZSBwaXQgdm9sdW1lLicsXG4gICAgY29zdDogNjgwLFxuICAgIGNhc2hWYWx1ZTogNzIsXG4gICAgZmlsbEFtb3VudDogOS41LFxuICAgIGNvbG9yOiAweGEyYTdhYixcbiAgICBzaGFwZTogJ3NsYWInLFxuICAgIHNjYWxlOiAwLjgwLFxuICAgIHNvdW5kVHlwZTogJ2hlYXZ5JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnb3JlX2dlb2RlJyxcbiAgICBuYW1lOiAnUmF3IE1pbmVyYWwgT3JlJyxcbiAgICBkZXNjcmlwdGlvbjogJ0hpZ2gtZGVuc2l0eSBnbGl0dGVyaW5nIG1pbmVyYWwgYm91bGRlcnMgd29ydGggdG9wIHNpdGUgYm9udXNlcy4nLFxuICAgIGNvc3Q6IDE0MDAsXG4gICAgY2FzaFZhbHVlOiAxNjUsXG4gICAgZmlsbEFtb3VudDogMTYuMCxcbiAgICBjb2xvcjogMHgzZWI4YzksXG4gICAgc2hhcGU6ICdvcmUnLFxuICAgIHNjYWxlOiAwLjc4LFxuICAgIHNvdW5kVHlwZTogJ2hlYXZ5JyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBBVVRPTUFUSU9OUzogQXV0b21hdGlvbkRlZltdID0gW1xuICB7XG4gICAgaWQ6ICdjaHV0ZV8xJyxcbiAgICBuYW1lOiAnR3Jhdml0eSBDaHV0ZSBCYXknLFxuICAgIGRlc2NyaXB0aW9uOiAnSW5zdGFsbHMgYW4gYXV0b21hdGVkIHJpbSBjaHV0ZSB0aGF0IHRpcHMgbWF0ZXJpYWwgaW50byB0aGUgcGl0LicsXG4gICAgYmFzZUNvc3Q6IDU1LFxuICAgIGNvc3RTY2FsZTogMS43NSxcbiAgICBtYXhMZXZlbDogNSxcbiAgICBiYXNlRHJvcHNQZXJTZWM6IDAuNjUsXG4gICAgdmFsdWVNdWx0aXBsaWVyOiAxLjAsXG4gICAgYmF5SW5kZXg6IDAsXG4gICAgYWNjZW50Q29sb3I6IDB4ZjVhNjIzLFxuICB9LFxuICB7XG4gICAgaWQ6ICdiZWx0XzInLFxuICAgIG5hbWU6ICdTb3J0aW5nIENvbnZleW9yIEJlbHQnLFxuICAgIGRlc2NyaXB0aW9uOiAnTW90b3JpemVkIHJvbGxlciBiZWx0IGNvbnRpbnVvdXNseSBmZWVkaW5nIHNvcnRlZCBncmF2ZWwgYW5kIHN0b25lLicsXG4gICAgYmFzZUNvc3Q6IDE3MCxcbiAgICBjb3N0U2NhbGU6IDEuOCxcbiAgICBtYXhMZXZlbDogNSxcbiAgICBiYXNlRHJvcHNQZXJTZWM6IDEuMTUsXG4gICAgdmFsdWVNdWx0aXBsaWVyOiAxLjI1LFxuICAgIGJheUluZGV4OiAxLFxuICAgIGFjY2VudENvbG9yOiAweGU2N2UyMixcbiAgfSxcbiAge1xuICAgIGlkOiAnaG9wcGVyXzMnLFxuICAgIG5hbWU6ICdEdWFsIEhvcHBlciBMb2FkZXInLFxuICAgIGRlc2NyaXB0aW9uOiAnVHdpbi1iaW4gcXVhcnJ5IGZlZWRlciBwb3VyaW5nIHN0ZWFkeSBzdHJlYW1zIG92ZXIgdGhlIGNsaWZmLicsXG4gICAgYmFzZUNvc3Q6IDQyMCxcbiAgICBjb3N0U2NhbGU6IDEuODUsXG4gICAgbWF4TGV2ZWw6IDUsXG4gICAgYmFzZURyb3BzUGVyU2VjOiAxLjcsXG4gICAgdmFsdWVNdWx0aXBsaWVyOiAxLjUsXG4gICAgYmF5SW5kZXg6IDIsXG4gICAgYWNjZW50Q29sb3I6IDB4MzhjOTdhLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjcmFuZV80JyxcbiAgICBuYW1lOiAnSGVhdnkgRHVtcCBDb252ZXlvcicsXG4gICAgZGVzY3JpcHRpb246ICdSZWluZm9yY2VkIGluZHVzdHJpYWwgbGluZSBkcm9wcGluZyBoZWF2eSBydWJibGUgJiBpcm9uIHNhbHZhZ2UuJyxcbiAgICBiYXNlQ29zdDogOTUwLFxuICAgIGNvc3RTY2FsZTogMS45LFxuICAgIG1heExldmVsOiA1LFxuICAgIGJhc2VEcm9wc1BlclNlYzogMi4zLFxuICAgIHZhbHVlTXVsdGlwbGllcjogMS45LFxuICAgIGJheUluZGV4OiAzLFxuICAgIGFjY2VudENvbG9yOiAweDRhYTNkZixcbiAgfSxcbiAge1xuICAgIGlkOiAnZmVlZGVyXzUnLFxuICAgIG5hbWU6ICdFeGNhdmF0b3IgUmltIEZlZWRlcicsXG4gICAgZGVzY3JpcHRpb246ICdIaWdoLXRocm91Z2hwdXQgc29ydGluZyByaWcgYnVpbHQgZm9yIGRlZXAgcXVhcnJ5IG9wZXJhdGlvbnMuJyxcbiAgICBiYXNlQ29zdDogMjEwMCxcbiAgICBjb3N0U2NhbGU6IDEuOTUsXG4gICAgbWF4TGV2ZWw6IDUsXG4gICAgYmFzZURyb3BzUGVyU2VjOiAzLjAsXG4gICAgdmFsdWVNdWx0aXBsaWVyOiAyLjUsXG4gICAgYmF5SW5kZXg6IDQsXG4gICAgYWNjZW50Q29sb3I6IDB4ZDk0ZjRmLFxuICB9LFxuICB7XG4gICAgaWQ6ICdtZWdhXzYnLFxuICAgIG5hbWU6ICdNZWdhIFF1YXJyeSBMaW5lJyxcbiAgICBkZXNjcmlwdGlvbjogJ1RvcC10aWVyIGF1dG9tYXRlZCBzb3J0aW5nIGNvbXBsZXggcmFpbmluZyBtYXNzaXZlIHBheW91dHMgbm9uc3RvcC4nLFxuICAgIGJhc2VDb3N0OiA0NTAwLFxuICAgIGNvc3RTY2FsZTogMi4wLFxuICAgIG1heExldmVsOiA1LFxuICAgIGJhc2VEcm9wc1BlclNlYzogNC4wLFxuICAgIHZhbHVlTXVsdGlwbGllcjogMy40LFxuICAgIGJheUluZGV4OiA1LFxuICAgIGFjY2VudENvbG9yOiAweGM1NmNmMCxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBUT09MX1VQR1JBREVTOiBUb29sVXBncmFkZURlZltdID0gW1xuICB7XG4gICAgaWQ6ICdzaG92ZWwnLFxuICAgIG5hbWU6ICdIYW5kaGVsZCBTaG92ZWwnLFxuICAgIHRpZXJOYW1lczogWydSdXN0eSBTaG92ZWwnLCAnU3RlZWwgU3BhZGUnLCAnVHJlbmNoIFNjb29wJywgJ0h5ZHJhdWxpYyBTaG92ZWwnLCAnUXVhcnJ5IEF1Z2VyJ10sXG4gICAgZGVzY3JpcHRpb246ICdGYXN0IHNjb29wcyBvdmVyIHRoZSByaW0uIFVwZ3JhZGVzIGFkZCBtb3JlIGNsb2RzIHBlciBzd2luZyBhbmQgZmFzdGVyIHJoeXRobS4nLFxuICAgIGJhc2VDb3N0OiAzNSxcbiAgICBjb3N0U2NhbGU6IDIuMSxcbiAgICBtYXhMZXZlbDogNSxcbiAgICBiYXNlQ29vbGRvd246IDAuMzYsXG4gICAgYmFzZUJhdGNoQ291bnQ6IDIsXG4gICAgYmFzZVNwZWVkOiAxMC41LFxuICB9LFxuICB7XG4gICAgaWQ6ICd3aGVlbGJhcnJvdycsXG4gICAgbmFtZTogJ0p1bmtlciBXaGVlbGJhcnJvdycsXG4gICAgdGllck5hbWVzOiBbJ0p1bmtlciBCYXJyb3cnLCAnU3RlZWwgQmFycm93JywgJ0R1YWwtV2hlZWwgQ2FydCcsICdNb3RvciBEdW1wIENhcnQnLCAnTG9hZGVyIEJ1Y2tldCddLFxuICAgIGRlc2NyaXB0aW9uOiAnSGVhdmVzIGEgaGVhdnkgYXZhbGFuY2hlIG9mIG1peGVkIGRlYnJpcyBpbnRvIHRoZSBwaXQgaW4gb25lIGR1bXAuJyxcbiAgICBiYXNlQ29zdDogNjUsXG4gICAgY29zdFNjYWxlOiAyLjE1LFxuICAgIG1heExldmVsOiA1LFxuICAgIGJhc2VDb29sZG93bjogMC44NSxcbiAgICBiYXNlQmF0Y2hDb3VudDogNSxcbiAgICBiYXNlU3BlZWQ6IDguOCxcbiAgfSxcbiAge1xuICAgIGlkOiAnbGF1bmNoZXInLFxuICAgIG5hbWU6ICdHcmF2aXR5IExhdW5jaGVyJyxcbiAgICB0aWVyTmFtZXM6IFsnR3Jhdml0eSBMYXVuY2hlcicsICdQbmV1bWF0aWMgQ2Fubm9uJywgJ0hlYXZ5IE1vcnRhcicsICdNYWctUmFpbCBDaHV0ZScsICdNYXNzIERyaXZlciddLFxuICAgIGRlc2NyaXB0aW9uOiAnRmlyZXMgaGlnaC12YWx1ZSBib3VsZGVycyAmIGdpcmRlcnMgZGVlcCBpbnRvIHRoZSBjZW50ZXIgb2YgdGhlIHBpdC4nLFxuICAgIGJhc2VDb3N0OiA5NSxcbiAgICBjb3N0U2NhbGU6IDIuMixcbiAgICBtYXhMZXZlbDogNSxcbiAgICBiYXNlQ29vbGRvd246IDAuNjIsXG4gICAgYmFzZUJhdGNoQ291bnQ6IDEsXG4gICAgYmFzZVNwZWVkOiAxOS41LFxuICB9LFxuXTtcblxuZXhwb3J0IGNvbnN0IEdFQVJfVVBHUkFERVM6IEdlYXJVcGdyYWRlRGVmW10gPSBbXG4gIHtcbiAgICBpZDogJ3JhaW5HZWFyJyxcbiAgICBuYW1lOiAnQWxsLVdlYXRoZXIgR3JpcCBSaWcnLFxuICAgIGRlc2NyaXB0aW9uOiAnUmVkdWNlcyBoZWF2eSByYWluIHNsaWNrbmVzcyBzbG93ZG93biBzbyB5b3Uga2VlcCBkcm9wcGluZyBmYXN0IGluIHN0b3Jtcy4nLFxuICAgIGJhc2VDb3N0OiAxMTAsXG4gICAgY29zdFNjYWxlOiAyLjIsXG4gICAgbWF4TGV2ZWw6IDQsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3ZhbHVlQm9vc3QnLFxuICAgIG5hbWU6ICdTaXRlIEFzc2F5IENvbnRyYWN0JyxcbiAgICBkZXNjcmlwdGlvbjogJ0luY3JlYXNlcyBjYXNoIHBheW91dCBmb3IgZXZlcnkgaXRlbSBoaXR0aW5nIHRoZSBwaXQgZmxvb3IgYnkgKzI1JSBwZXIgbGV2ZWwuJyxcbiAgICBiYXNlQ29zdDogMTYwLFxuICAgIGNvc3RTY2FsZTogMi4yNSxcbiAgICBtYXhMZXZlbDogNSxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBjYXNoOiAwLFxuICB0b3RhbEVhcm5lZDogMCxcbiAgcGl0VGllcjogMSxcbiAgcGl0RmlsbDogMCxcbiAgcGl0Q2FwYWNpdHk6IDI2MCxcbiAgaXRlbXNEcm9wcGVkOiAwLFxuICB1bmxvY2tlZE1hdGVyaWFsczogWyd0b3Bzb2lsJ10sXG4gIGF1dG9tYXRpb25MZXZlbHM6IHt9LFxuICB0b29sTGV2ZWxzOiB7IHNob3ZlbDogMSwgd2hlZWxiYXJyb3c6IDEsIGxhdW5jaGVyOiAxIH0sXG4gIGdlYXJMZXZlbHM6IHsgcmFpbkdlYXI6IDAsIHZhbHVlQm9vc3Q6IDAgfSxcbiAgYWN0aXZlVG9vbDogJ3Nob3ZlbCcsXG59O1xuIiwgImltcG9ydCB7IERFRkFVTFRfU0FWRSwgU2F2ZURhdGEsIFRvb2xJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdhYnlzc190eWNvb25fc2F2ZV92MSc7XG5jb25zdCBtZW1vcnlGYWxsYmFjayA9IG5ldyBNYXA8c3RyaW5nLCBzdHJpbmc+KCk7XG5cbmZ1bmN0aW9uIHNhZmVMb2NhbEdldChrZXk6IHN0cmluZyk6IHN0cmluZyB8IG51bGwge1xuICB0cnkge1xuICAgIHJldHVybiB3aW5kb3cubG9jYWxTdG9yYWdlLmdldEl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIG1lbW9yeUZhbGxiYWNrLmdldChrZXkpID8/IG51bGw7XG4gIH1cbn1cblxuZnVuY3Rpb24gc2FmZUxvY2FsU2V0KGtleTogc3RyaW5nLCB2YWx1ZTogc3RyaW5nKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgd2luZG93LmxvY2FsU3RvcmFnZS5zZXRJdGVtKGtleSwgdmFsdWUpO1xuICB9IGNhdGNoIHtcbiAgICBtZW1vcnlGYWxsYmFjay5zZXQoa2V5LCB2YWx1ZSk7XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGh5ZHJhdGVTYXZlKHJhdzogdW5rbm93bik6IFNhdmVEYXRhIHtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIH1cbiAgY29uc3Qgb2JqID0gcmF3IGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+O1xuICBjb25zdCB0b29sTGV2ZWxzUmF3ID0gKG9iai50b29sTGV2ZWxzICYmIHR5cGVvZiBvYmoudG9vbExldmVscyA9PT0gJ29iamVjdCcgPyBvYmoudG9vbExldmVscyA6IHt9KSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPjtcbiAgY29uc3QgZ2VhckxldmVsc1JhdyA9IChvYmouZ2VhckxldmVscyAmJiB0eXBlb2Ygb2JqLmdlYXJMZXZlbHMgPT09ICdvYmplY3QnID8gb2JqLmdlYXJMZXZlbHMgOiB7fSkgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj47XG4gIGNvbnN0IGF1dG9MZXZlbHNSYXcgPSAob2JqLmF1dG9tYXRpb25MZXZlbHMgJiYgdHlwZW9mIG9iai5hdXRvbWF0aW9uTGV2ZWxzID09PSAnb2JqZWN0JyA/IG9iai5hdXRvbWF0aW9uTGV2ZWxzIDoge30pIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+O1xuXG4gIGNvbnN0IGF1dG9DbGVhbjogUmVjb3JkPHN0cmluZywgbnVtYmVyPiA9IHt9O1xuICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhhdXRvTGV2ZWxzUmF3KSkge1xuICAgIGlmICh0eXBlb2YgdiA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKHYpICYmIHYgPj0gMCkge1xuICAgICAgYXV0b0NsZWFuW2tdID0gTWF0aC5taW4oMTAsIE1hdGguZmxvb3IodikpO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHVubG9ja2VkID0gQXJyYXkuaXNBcnJheShvYmoudW5sb2NrZWRNYXRlcmlhbHMpXG4gICAgPyBvYmoudW5sb2NrZWRNYXRlcmlhbHMuZmlsdGVyKCh4KTogeCBpcyBzdHJpbmcgPT4gdHlwZW9mIHggPT09ICdzdHJpbmcnKVxuICAgIDogWyd0b3Bzb2lsJ107XG4gIGlmICghdW5sb2NrZWQuaW5jbHVkZXMoJ3RvcHNvaWwnKSkgdW5sb2NrZWQudW5zaGlmdCgndG9wc29pbCcpO1xuXG4gIGNvbnN0IGFjdGl2ZVRvb2wgPSAob2JqLmFjdGl2ZVRvb2wgPT09ICdzaG92ZWwnIHx8IG9iai5hY3RpdmVUb29sID09PSAnd2hlZWxiYXJyb3cnIHx8IG9iai5hY3RpdmVUb29sID09PSAnbGF1bmNoZXInKVxuICAgID8gKG9iai5hY3RpdmVUb29sIGFzIFRvb2xJZClcbiAgICA6ICdzaG92ZWwnO1xuXG4gIHJldHVybiB7XG4gICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICBjYXNoOiB0eXBlb2Ygb2JqLmNhc2ggPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShvYmouY2FzaCkgJiYgb2JqLmNhc2ggPj0gMCA/IG9iai5jYXNoIDogMCxcbiAgICB0b3RhbEVhcm5lZDogdHlwZW9mIG9iai50b3RhbEVhcm5lZCA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKG9iai50b3RhbEVhcm5lZCkgJiYgb2JqLnRvdGFsRWFybmVkID49IDAgPyBvYmoudG90YWxFYXJuZWQgOiAwLFxuICAgIHBpdFRpZXI6IHR5cGVvZiBvYmoucGl0VGllciA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKG9iai5waXRUaWVyKSAmJiBvYmoucGl0VGllciA+PSAxID8gTWF0aC5mbG9vcihvYmoucGl0VGllcikgOiAxLFxuICAgIHBpdEZpbGw6IHR5cGVvZiBvYmoucGl0RmlsbCA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKG9iai5waXRGaWxsKSAmJiBvYmoucGl0RmlsbCA+PSAwID8gb2JqLnBpdEZpbGwgOiAwLFxuICAgIHBpdENhcGFjaXR5OiB0eXBlb2Ygb2JqLnBpdENhcGFjaXR5ID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUob2JqLnBpdENhcGFjaXR5KSAmJiBvYmoucGl0Q2FwYWNpdHkgPiA1MCA/IG9iai5waXRDYXBhY2l0eSA6IDI2MCxcbiAgICBpdGVtc0Ryb3BwZWQ6IHR5cGVvZiBvYmouaXRlbXNEcm9wcGVkID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUob2JqLml0ZW1zRHJvcHBlZCkgJiYgb2JqLml0ZW1zRHJvcHBlZCA+PSAwID8gTWF0aC5mbG9vcihvYmouaXRlbXNEcm9wcGVkKSA6IDAsXG4gICAgdW5sb2NrZWRNYXRlcmlhbHM6IHVubG9ja2VkLFxuICAgIGF1dG9tYXRpb25MZXZlbHM6IGF1dG9DbGVhbixcbiAgICB0b29sTGV2ZWxzOiB7XG4gICAgICBzaG92ZWw6IHR5cGVvZiB0b29sTGV2ZWxzUmF3LnNob3ZlbCA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKHRvb2xMZXZlbHNSYXcuc2hvdmVsKSA/IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodG9vbExldmVsc1Jhdy5zaG92ZWwpKSA6IDEsXG4gICAgICB3aGVlbGJhcnJvdzogdHlwZW9mIHRvb2xMZXZlbHNSYXcud2hlZWxiYXJyb3cgPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZSh0b29sTGV2ZWxzUmF3LndoZWVsYmFycm93KSA/IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodG9vbExldmVsc1Jhdy53aGVlbGJhcnJvdykpIDogMSxcbiAgICAgIGxhdW5jaGVyOiB0eXBlb2YgdG9vbExldmVsc1Jhdy5sYXVuY2hlciA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKHRvb2xMZXZlbHNSYXcubGF1bmNoZXIpID8gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcih0b29sTGV2ZWxzUmF3LmxhdW5jaGVyKSkgOiAxLFxuICAgIH0sXG4gICAgZ2VhckxldmVsczoge1xuICAgICAgcmFpbkdlYXI6IHR5cGVvZiBnZWFyTGV2ZWxzUmF3LnJhaW5HZWFyID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUoZ2VhckxldmVsc1Jhdy5yYWluR2VhcikgPyBNYXRoLm1heCgwLCBNYXRoLmZsb29yKGdlYXJMZXZlbHNSYXcucmFpbkdlYXIpKSA6IDAsXG4gICAgICB2YWx1ZUJvb3N0OiB0eXBlb2YgZ2VhckxldmVsc1Jhdy52YWx1ZUJvb3N0ID09PSAnbnVtYmVyJyAmJiBOdW1iZXIuaXNGaW5pdGUoZ2VhckxldmVsc1Jhdy52YWx1ZUJvb3N0KSA/IE1hdGgubWF4KDAsIE1hdGguZmxvb3IoZ2VhckxldmVsc1Jhdy52YWx1ZUJvb3N0KSkgOiAwLFxuICAgIH0sXG4gICAgYWN0aXZlVG9vbCxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTYXZlKCk6IFByb21pc2U8U2F2ZURhdGE+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZSkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB0aW1lb3V0ID0gbmV3IFByb21pc2U8bnVsbD4oKHJlc29sdmUpID0+IHNldFRpbWVvdXQoKCkgPT4gcmVzb2x2ZShudWxsKSwgNjAwKSk7XG4gICAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBQcm9taXNlLnJhY2UoW3N0b3JhZ2UuZ2V0KFNBVkVfS0VZLCBudWxsKSwgdGltZW91dF0pO1xuICAgICAgcmV0dXJuIGh5ZHJhdGVTYXZlKGxvYWRlZCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gICAgfVxuICB9XG4gIGNvbnN0IHJhdyA9IHNhZmVMb2NhbEdldChTQVZFX0tFWSk7XG4gIGlmICghcmF3KSByZXR1cm4gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIHRyeSB7XG4gICAgcmV0dXJuIGh5ZHJhdGVTYXZlKEpTT04ucGFyc2UocmF3KSk7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gcGVyc2lzdFNhdmUoZGF0YTogU2F2ZURhdGEpOiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZSkge1xuICAgIHZvaWQgc3RvcmFnZS5zZXQoU0FWRV9LRVksIGRhdGEpLmNhdGNoKCgpID0+IHt9KTtcbiAgfSBlbHNlIHtcbiAgICBzYWZlTG9jYWxTZXQoU0FWRV9LRVksIEpTT04uc3RyaW5naWZ5KGRhdGEpKTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShnZXRTbmFwc2hvdDogKCkgPT4gU2F2ZURhdGEpOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoXG4gICAgICAoKSA9PiAoeyBbU0FWRV9LRVldOiBnZXRTbmFwc2hvdCgpIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxMDAwMCB9XG4gICAgKTtcbiAgfVxuICBjb25zdCBoYW5kbGVyID0gKCkgPT4gcGVyc2lzdFNhdmUoZ2V0U25hcHNob3QoKSk7XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsIGhhbmRsZXIpO1xuICByZXR1cm4gKCkgPT4gd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgaGFuZGxlcik7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKFxuICBhY3RpdmU6IGJvb2xlYW4sXG4gIG9uTG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkXG4pOiB2b2lkIHtcbiAgaWYgKCFhY3RpdmUpIHtcbiAgICB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMobnVsbCk7XG4gICAgcmV0dXJuO1xuICB9XG4gIHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyh7XG4gICAgZHBhZDogJ3dhc2QnLFxuICAgIGE6IHsgbGFiZWw6ICdEUk9QJywga2V5OiAnU3BhY2UnIH0sXG4gICAgYjogeyBsYWJlbDogJ0xFREdFUicsIGtleTogJ0tleUUnIH0sXG4gICAgeTogeyBsYWJlbDogJ1RPT0wnLCBrZXk6ICdLZXlRJyB9LFxuICAgIGxvb2s6IG9uTG9vayxcbiAgfSk7XG59XG4iLCAiaW1wb3J0ICogYXMgVEhSRUUgZnJvbSAndGhyZWUnO1xuaW1wb3J0IHsgR0xURkxvYWRlciB9IGZyb20gJ3RocmVlL2FkZG9ucy9sb2FkZXJzL0dMVEZMb2FkZXIuanMnO1xuaW1wb3J0IHsgVG9vbElkIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBQTEFZRVJfTUFYX1JBRElVUywgUExBWUVSX01JTl9SQURJVVMgfSBmcm9tICcuL3dvcmxkJztcblxuZXhwb3J0IGNsYXNzIFBsYXllckNvbnRyb2xsZXIge1xuICBwdWJsaWMgcmVhZG9ubHkgY2FtZXJhOiBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYTtcbiAgcHVibGljIHJlYWRvbmx5IHBvc2l0aW9uID0gbmV3IFRIUkVFLlZlY3RvcjMoMCwgMS44LCAxNy44KTtcbiAgcHVibGljIHlhdyA9IDA7IC8vIExvb2tpbmcgdG93YXJkIC1aIChzdHJhaWdodCBhY3Jvc3MgdGhlIHBpdCEpXG4gIHB1YmxpYyBwaXRjaCA9IC0wLjI2OyAvLyBTbGlnaHRseSBhbmdsZWQgZG93biBpbnRvIHRoZSBtYXNzaXZlIHBpdFxuXG4gIHB1YmxpYyBpc1BvaW50ZXJMb2NrZWQgPSBmYWxzZTtcbiAgcHVibGljIGFjdGl2ZVRvb2w6IFRvb2xJZCA9ICdzaG92ZWwnO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkga2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIHJlYWRvbmx5IHZpZXdtb2RlbFJvb3QgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgcHJpdmF0ZSByZWFkb25seSB2aWV3bW9kZWxzOiBQYXJ0aWFsPFJlY29yZDxUb29sSWQsIFRIUkVFLkdyb3VwPj4gPSB7fTtcbiAgcHJpdmF0ZSBzd2luZ1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBzd2luZ0R1cmF0aW9uID0gMC4yODtcbiAgcHJpdmF0ZSBib2JQaGFzZSA9IDA7XG4gIHByaXZhdGUgaXNEcmFnZ2luZ0xvb2sgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0TW91c2VYID0gMDtcbiAgcHJpdmF0ZSBsYXN0TW91c2VZID0gMDtcblxuICBwcml2YXRlIHJlYWRvbmx5IG1vdmVTcGVlZCA9IDcuNDtcbiAgcHJpdmF0ZSByZWFkb25seSByYXljYXN0ZXIgPSBuZXcgVEhSRUUuUmF5Y2FzdGVyKCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgY2VudGVyTkRDID0gbmV3IFRIUkVFLlZlY3RvcjIoMCwgMCk7XG5cbiAgY29uc3RydWN0b3IoY2FtZXJhOiBUSFJFRS5QZXJzcGVjdGl2ZUNhbWVyYSwgY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCwgbG9hZGVyOiBHTFRGTG9hZGVyKSB7XG4gICAgdGhpcy5jYW1lcmEgPSBjYW1lcmE7XG4gICAgdGhpcy5jYW1lcmEucm90YXRpb24ub3JkZXIgPSAnWVhaJztcbiAgICB0aGlzLmNhbWVyYS5hZGQodGhpcy52aWV3bW9kZWxSb290KTtcblxuICAgIC8vIFN1YnRsZSByaW0gbGlnaHQgYXR0YWNoZWQgdG8gY2FtZXJhIHNvIGZpcnN0LXBlcnNvbiB0b29scyBhcmUgYWx3YXlzIGNyaXNwbHkgbGl0XG4gICAgY29uc3Qgdm1MaWdodCA9IG5ldyBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0KDB4ZmZmNGUwLCAwLjkpO1xuICAgIHZtTGlnaHQucG9zaXRpb24uc2V0KDEuMiwgMS42LCAxLjIpO1xuICAgIHRoaXMuY2FtZXJhLmFkZCh2bUxpZ2h0KTtcblxuICAgIHRoaXMubG9hZFZpZXdtb2RlbHMobG9hZGVyKTtcbiAgICB0aGlzLmJpbmRJbnB1dChjYW52YXMpO1xuICAgIHRoaXMuYXBwbHlDYW1lcmFUcmFuc2Zvcm0oKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFZpZXdtb2RlbHMobG9hZGVyOiBHTFRGTG9hZGVyKTogdm9pZCB7XG4gICAgY29uc3QgY29uZmlnczogeyBpZDogVG9vbElkOyBmaWxlOiBzdHJpbmc7IHBvczogW251bWJlciwgbnVtYmVyLCBudW1iZXJdOyByb3Q6IFtudW1iZXIsIG51bWJlciwgbnVtYmVyXTsgc2NhbGU6IG51bWJlciB9W10gPSBbXG4gICAgICB7IGlkOiAnc2hvdmVsJywgZmlsZTogJ2Fzc2V0cy9tb2RlbHMvc2hvdmVsX3ZtLmdsYicsIHBvczogWzAuNDYsIC0wLjQ0LCAtMC43OF0sIHJvdDogWzAuMTYsIC0wLjI0LCAwLjA4XSwgc2NhbGU6IDAuNzIgfSxcbiAgICAgIHsgaWQ6ICd3aGVlbGJhcnJvdycsIGZpbGU6ICdhc3NldHMvbW9kZWxzL3doZWVsYmFycm93X3ZtLmdsYicsIHBvczogWzAuMCwgLTAuNjQsIC0xLjA1XSwgcm90OiBbMC4xNCwgMCwgMF0sIHNjYWxlOiAwLjY4IH0sXG4gICAgICB7IGlkOiAnbGF1bmNoZXInLCBmaWxlOiAnYXNzZXRzL21vZGVscy9sYXVuY2hlcl92bS5nbGInLCBwb3M6IFswLjQ0LCAtMC4zOCwgLTAuNzRdLCByb3Q6IFswLjA1LCAtMC4xLCAwXSwgc2NhbGU6IDAuNzQgfSxcbiAgICBdO1xuXG4gICAgZm9yIChjb25zdCBjZmcgb2YgY29uZmlncykge1xuICAgICAgbG9hZGVyLmxvYWQoY2ZnLmZpbGUsIChnbHRmKSA9PiB7XG4gICAgICAgIGNvbnN0IGcgPSBnbHRmLnNjZW5lO1xuICAgICAgICBnLnBvc2l0aW9uLnNldCguLi5jZmcucG9zKTtcbiAgICAgICAgZy5yb3RhdGlvbi5zZXQoLi4uY2ZnLnJvdCk7XG4gICAgICAgIGcuc2NhbGUuc2V0U2NhbGFyKGNmZy5zY2FsZSk7XG4gICAgICAgIGcudmlzaWJsZSA9IHRoaXMuYWN0aXZlVG9vbCA9PT0gY2ZnLmlkO1xuICAgICAgICBnLnRyYXZlcnNlKChjKSA9PiB7XG4gICAgICAgICAgaWYgKGMgaW5zdGFuY2VvZiBUSFJFRS5NZXNoKSB7XG4gICAgICAgICAgICBjLmNhc3RTaGFkb3cgPSBmYWxzZTtcbiAgICAgICAgICAgIGMucmVjZWl2ZVNoYWRvdyA9IGZhbHNlO1xuICAgICAgICAgIH1cbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMudmlld21vZGVsUm9vdC5hZGQoZyk7XG4gICAgICAgIHRoaXMudmlld21vZGVsc1tjZmcuaWRdID0gZztcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRUb29sKHRvb2w6IFRvb2xJZCk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlVG9vbCA9IHRvb2w7XG4gICAgZm9yIChjb25zdCBbaWQsIGddIG9mIE9iamVjdC5lbnRyaWVzKHRoaXMudmlld21vZGVscykpIHtcbiAgICAgIGlmIChnKSBnLnZpc2libGUgPSBpZCA9PT0gdG9vbDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclRvb2xBbmltYXRpb24oZHVyYXRpb24gPSAwLjI4KTogdm9pZCB7XG4gICAgdGhpcy5zd2luZ0R1cmF0aW9uID0gTWF0aC5tYXgoMC4xNiwgZHVyYXRpb24pO1xuICAgIHRoaXMuc3dpbmdUaW1lciA9IHRoaXMuc3dpbmdEdXJhdGlvbjtcbiAgfVxuXG4gIHB1YmxpYyBsb29rQnkoZHg6IG51bWJlciwgZHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNlbnMgPSAwLjAwMjQ7XG4gICAgdGhpcy55YXcgLT0gZHggKiBzZW5zO1xuICAgIHRoaXMucGl0Y2ggPSBNYXRoLm1heCgtMS4yOCwgTWF0aC5taW4oMS4xNSwgdGhpcy5waXRjaCAtIGR5ICogc2VucykpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXQoY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIHRoaXMua2V5cy5hZGQoZS5jb2RlKTtcbiAgICB9KTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5dXAnLCAoZSkgPT4ge1xuICAgICAgdGhpcy5rZXlzLmRlbGV0ZShlLmNvZGUpO1xuICAgIH0pO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdibHVyJywgKCkgPT4ge1xuICAgICAgdGhpcy5rZXlzLmNsZWFyKCk7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmdMb29rID0gZmFsc2U7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybG9ja2NoYW5nZScsICgpID0+IHtcbiAgICAgIHRoaXMuaXNQb2ludGVyTG9ja2VkID0gZG9jdW1lbnQucG9pbnRlckxvY2tFbGVtZW50ID09PSBjYW52YXM7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKCdtb3VzZW1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuaXNQb2ludGVyTG9ja2VkKSB7XG4gICAgICAgIHRoaXMubG9va0J5KGUubW92ZW1lbnRYLCBlLm1vdmVtZW50WSk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuaXNEcmFnZ2luZ0xvb2spIHtcbiAgICAgICAgY29uc3QgZHggPSBlLmNsaWVudFggLSB0aGlzLmxhc3RNb3VzZVg7XG4gICAgICAgIGNvbnN0IGR5ID0gZS5jbGllbnRZIC0gdGhpcy5sYXN0TW91c2VZO1xuICAgICAgICB0aGlzLmxhc3RNb3VzZVggPSBlLmNsaWVudFg7XG4gICAgICAgIHRoaXMubGFzdE1vdXNlWSA9IGUuY2xpZW50WTtcbiAgICAgICAgdGhpcy5sb29rQnkoZHggKiAxLjQsIGR5ICogMS40KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCdtb3VzZWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUuYnV0dG9uID09PSAyKSB7XG4gICAgICAgIHRoaXMuaXNEcmFnZ2luZ0xvb2sgPSB0cnVlO1xuICAgICAgICB0aGlzLmxhc3RNb3VzZVggPSBlLmNsaWVudFg7XG4gICAgICAgIHRoaXMubGFzdE1vdXNlWSA9IGUuY2xpZW50WTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcignbW91c2V1cCcsICgpID0+IHtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ0xvb2sgPSBmYWxzZTtcbiAgICB9KTtcbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignY29udGV4dG1lbnUnLCAoZSkgPT4gZS5wcmV2ZW50RGVmYXVsdCgpKTtcbiAgfVxuXG4gIHB1YmxpYyByZXF1ZXN0UG9pbnRlckxvY2soY2FudmFzOiBIVE1MQ2FudmFzRWxlbWVudCk6IHZvaWQge1xuICAgIGlmIChkb2N1bWVudC5wb2ludGVyTG9ja0VsZW1lbnQgPT09IGNhbnZhcykgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBwID0gY2FudmFzLnJlcXVlc3RQb2ludGVyTG9jaz8uKCkgYXMgdW5rbm93biBhcyBQcm9taXNlPHZvaWQ+IHwgdW5kZWZpbmVkO1xuICAgICAgaWYgKHAgJiYgdHlwZW9mIHAuY2F0Y2ggPT09ICdmdW5jdGlvbicpIHAuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSGVhZGxlc3Mgb3Igc2FuZGJveGVkIGJyb3dzZXJzIG1heSBkZWNsaW5lIHBvaW50ZXIgbG9jazsgZmFsbGJhY2sgY29udHJvbHMgc3RpbGwgd29ya1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBleGl0UG9pbnRlckxvY2soKTogdm9pZCB7XG4gICAgaWYgKGRvY3VtZW50LnBvaW50ZXJMb2NrRWxlbWVudCkge1xuICAgICAgdHJ5IHtcbiAgICAgICAgZG9jdW1lbnQuZXhpdFBvaW50ZXJMb2NrKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgLy8gaWdub3JlXG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldEZvcndhcmRWZWN0b3IodGFyZ2V0ID0gbmV3IFRIUkVFLlZlY3RvcjMoKSk6IFRIUkVFLlZlY3RvcjMge1xuICAgIHRoaXMuY2FtZXJhLmdldFdvcmxkRGlyZWN0aW9uKHRhcmdldCk7XG4gICAgcmV0dXJuIHRhcmdldDtcbiAgfVxuXG4gIHB1YmxpYyBpc0xvb2tpbmdBdFJlZ2lzdGVyKHJlZ2lzdGVyTWVzaGVzOiBUSFJFRS5PYmplY3QzRFtdLCBkZXNrUG9zOiBUSFJFRS5WZWN0b3IzKTogYm9vbGVhbiB7XG4gICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QodGhpcy5wb3NpdGlvbi54IC0gZGVza1Bvcy54LCB0aGlzLnBvc2l0aW9uLnogLSBkZXNrUG9zLnopO1xuICAgIGlmIChkaXN0ID4gNi4yKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKGRpc3QgPCAzLjQpIHJldHVybiB0cnVlO1xuICAgIGlmIChyZWdpc3Rlck1lc2hlcy5sZW5ndGggPT09IDApIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLnJheWNhc3Rlci5zZXRGcm9tQ2FtZXJhKHRoaXMuY2VudGVyTkRDLCB0aGlzLmNhbWVyYSk7XG4gICAgdGhpcy5yYXljYXN0ZXIuZmFyID0gNi41O1xuICAgIGNvbnN0IGhpdHMgPSB0aGlzLnJheWNhc3Rlci5pbnRlcnNlY3RPYmplY3RzKHJlZ2lzdGVyTWVzaGVzLCBmYWxzZSk7XG4gICAgcmV0dXJuIGhpdHMubGVuZ3RoID4gMDtcbiAgfVxuXG4gIHB1YmxpYyBtb3ZlVG8oeDogbnVtYmVyLCB6OiBudW1iZXIsIGxvb2tBdFg6IG51bWJlciwgbG9va0F0WTogbnVtYmVyLCBsb29rQXRaOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnBvc2l0aW9uLnNldCh4LCAxLjgsIHopO1xuICAgIGNvbnN0IGR4ID0gbG9va0F0WCAtIHg7XG4gICAgY29uc3QgZHkgPSBsb29rQXRZIC0gMS44O1xuICAgIGNvbnN0IGR6ID0gbG9va0F0WiAtIHo7XG4gICAgdGhpcy55YXcgPSBNYXRoLmF0YW4yKC1keCwgLWR6KTtcbiAgICBjb25zdCBob3JpeiA9IE1hdGguaHlwb3QoZHgsIGR6KTtcbiAgICB0aGlzLnBpdGNoID0gTWF0aC5tYXgoLTEuMjUsIE1hdGgubWluKDEuMSwgTWF0aC5hdGFuMihkeSwgaG9yaXopKSk7XG4gICAgdGhpcy5hcHBseUNhbWVyYVRyYW5zZm9ybSgpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyLCBjYW5Db250cm9sOiBib29sZWFuLCBpc1JhaW5pbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBsZXQgbW92ZUZvcndhcmQgPSAwO1xuICAgIGxldCBtb3ZlUmlnaHQgPSAwO1xuXG4gICAgaWYgKGNhbkNvbnRyb2wpIHtcbiAgICAgIGlmICh0aGlzLmtleXMuaGFzKCdLZXlXJykgfHwgdGhpcy5rZXlzLmhhcygnQXJyb3dVcCcpKSBtb3ZlRm9yd2FyZCArPSAxO1xuICAgICAgaWYgKHRoaXMua2V5cy5oYXMoJ0tleVMnKSB8fCB0aGlzLmtleXMuaGFzKCdBcnJvd0Rvd24nKSkgbW92ZUZvcndhcmQgLT0gMTtcbiAgICAgIGlmICh0aGlzLmtleXMuaGFzKCdLZXlEJykgfHwgdGhpcy5rZXlzLmhhcygnQXJyb3dSaWdodCcpKSBtb3ZlUmlnaHQgKz0gMTtcbiAgICAgIGlmICh0aGlzLmtleXMuaGFzKCdLZXlBJykgfHwgdGhpcy5rZXlzLmhhcygnQXJyb3dMZWZ0JykpIG1vdmVSaWdodCAtPSAxO1xuXG4gICAgICAvLyBIYXJkd2FyZSBnYW1lcGFkIHBvbGxpbmdcbiAgICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMgPyBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKSA6IFtdO1xuICAgICAgY29uc3QgcGFkID0gcGFkc1swXTtcbiAgICAgIGlmIChwYWQpIHtcbiAgICAgICAgaWYgKE1hdGguYWJzKHBhZC5heGVzWzBdKSA+IDAuMTgpIG1vdmVSaWdodCArPSBwYWQuYXhlc1swXTtcbiAgICAgICAgaWYgKE1hdGguYWJzKHBhZC5heGVzWzFdKSA+IDAuMTgpIG1vdmVGb3J3YXJkIC09IHBhZC5heGVzWzFdO1xuICAgICAgICBpZiAoTWF0aC5hYnMocGFkLmF4ZXNbMl0pID4gMC4xOCkgdGhpcy55YXcgLT0gcGFkLmF4ZXNbMl0gKiBkdCAqIDIuNDtcbiAgICAgICAgaWYgKE1hdGguYWJzKHBhZC5heGVzWzNdKSA+IDAuMTgpIHtcbiAgICAgICAgICB0aGlzLnBpdGNoID0gTWF0aC5tYXgoLTEuMjUsIE1hdGgubWluKDEuMSwgdGhpcy5waXRjaCAtIHBhZC5heGVzWzNdICogZHQgKiAxLjkpKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QobW92ZUZvcndhcmQsIG1vdmVSaWdodCk7XG4gICAgaWYgKGxlbiA+IDAuMDEpIHtcbiAgICAgIG1vdmVGb3J3YXJkIC89IE1hdGgubWF4KDEsIGxlbik7XG4gICAgICBtb3ZlUmlnaHQgLz0gTWF0aC5tYXgoMSwgbGVuKTtcbiAgICAgIGNvbnN0IGZ3ZFggPSAtTWF0aC5zaW4odGhpcy55YXcpO1xuICAgICAgY29uc3QgZndkWiA9IC1NYXRoLmNvcyh0aGlzLnlhdyk7XG4gICAgICBjb25zdCByaWdodFggPSBNYXRoLmNvcyh0aGlzLnlhdyk7XG4gICAgICBjb25zdCByaWdodFogPSAtTWF0aC5zaW4odGhpcy55YXcpO1xuICAgICAgY29uc3Qgc3BlZWQgPSB0aGlzLm1vdmVTcGVlZCAqIChpc1JhaW5pbmcgPyAwLjkgOiAxLjApO1xuICAgICAgdGhpcy5wb3NpdGlvbi54ICs9IChmd2RYICogbW92ZUZvcndhcmQgKyByaWdodFggKiBtb3ZlUmlnaHQpICogc3BlZWQgKiBkdDtcbiAgICAgIHRoaXMucG9zaXRpb24ueiArPSAoZndkWiAqIG1vdmVGb3J3YXJkICsgcmlnaHRaICogbW92ZVJpZ2h0KSAqIHNwZWVkICogZHQ7XG4gICAgICB0aGlzLmJvYlBoYXNlICs9IGR0ICogOS41O1xuICAgIH1cblxuICAgIC8vIENsYW1wIHBsYXllciB0byB0aGUgd2Fsa2FibGUgcmluZyBhcm91bmQgdGhlIHBpdCByaW0gKG5ldmVyIGZhbGxzIGludG8gdGhlIHBpdCEpXG4gICAgY29uc3QgciA9IE1hdGguaHlwb3QodGhpcy5wb3NpdGlvbi54LCB0aGlzLnBvc2l0aW9uLnopO1xuICAgIGlmIChyIDwgUExBWUVSX01JTl9SQURJVVMpIHtcbiAgICAgIGNvbnN0IHNjYWxlID0gUExBWUVSX01JTl9SQURJVVMgLyBNYXRoLm1heChyLCAwLjAwMSk7XG4gICAgICB0aGlzLnBvc2l0aW9uLnggKj0gc2NhbGU7XG4gICAgICB0aGlzLnBvc2l0aW9uLnogKj0gc2NhbGU7XG4gICAgfSBlbHNlIGlmIChyID4gUExBWUVSX01BWF9SQURJVVMpIHtcbiAgICAgIGNvbnN0IHNjYWxlID0gUExBWUVSX01BWF9SQURJVVMgLyByO1xuICAgICAgdGhpcy5wb3NpdGlvbi54ICo9IHNjYWxlO1xuICAgICAgdGhpcy5wb3NpdGlvbi56ICo9IHNjYWxlO1xuICAgIH1cblxuICAgIC8vIEtlZXAgcGxheWVyIGZyb20gY2xpcHBpbmcgdGhyb3VnaCB0aGUgb3BlcmF0b3IncyBkZXNrXG4gICAgY29uc3QgZGVza0R4ID0gdGhpcy5wb3NpdGlvbi54IC0gNy4yO1xuICAgIGNvbnN0IGRlc2tEeiA9IHRoaXMucG9zaXRpb24ueiAtIDE0Ljg7XG4gICAgY29uc3QgZGVza0Rpc3QgPSBNYXRoLmh5cG90KGRlc2tEeCwgZGVza0R6KTtcbiAgICBpZiAoZGVza0Rpc3QgPCAyLjA1KSB7XG4gICAgICBjb25zdCBwdXNoID0gMi4wNSAvIE1hdGgubWF4KGRlc2tEaXN0LCAwLjAwMSk7XG4gICAgICB0aGlzLnBvc2l0aW9uLnggPSA3LjIgKyBkZXNrRHggKiBwdXNoO1xuICAgICAgdGhpcy5wb3NpdGlvbi56ID0gMTQuOCArIGRlc2tEeiAqIHB1c2g7XG4gICAgfVxuXG4gICAgLy8gQW5pbWF0ZSB2aWV3bW9kZWwgYm9iICsgdG9vbCBhY3Rpb24gc3dpbmcvZHVtcC9yZWNvaWxcbiAgICBsZXQgc3dpbmdYID0gMDtcbiAgICBsZXQgc3dpbmdZID0gMDtcbiAgICBsZXQgc3dpbmdaID0gMDtcbiAgICBsZXQgc3dpbmdQaXRjaCA9IDA7XG5cbiAgICBpZiAodGhpcy5zd2luZ1RpbWVyID4gMCkge1xuICAgICAgdGhpcy5zd2luZ1RpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zd2luZ1RpbWVyIC0gZHQpO1xuICAgICAgY29uc3QgcCA9IDEgLSB0aGlzLnN3aW5nVGltZXIgLyB0aGlzLnN3aW5nRHVyYXRpb247XG4gICAgICBjb25zdCBhcmNoID0gTWF0aC5zaW4ocCAqIE1hdGguUEkpO1xuICAgICAgaWYgKHRoaXMuYWN0aXZlVG9vbCA9PT0gJ3Nob3ZlbCcpIHtcbiAgICAgICAgc3dpbmdQaXRjaCA9IGFyY2ggKiAwLjY1O1xuICAgICAgICBzd2luZ1ogPSAtYXJjaCAqIDAuMjQ7XG4gICAgICAgIHN3aW5nWSA9IGFyY2ggKiAwLjE0O1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZVRvb2wgPT09ICd3aGVlbGJhcnJvdycpIHtcbiAgICAgICAgc3dpbmdQaXRjaCA9IC1hcmNoICogMC43MjtcbiAgICAgICAgc3dpbmdaID0gLWFyY2ggKiAwLjI4O1xuICAgICAgICBzd2luZ1kgPSBhcmNoICogMC4xODtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEdyYXZpdHkgbGF1bmNoZXIga2lja2JhY2sgcmVjb2lsXG4gICAgICAgIGNvbnN0IGtpY2sgPSBNYXRoLnNpbihNYXRoLm1pbigxLCBwICogMi4yKSAqIE1hdGguUEkpICogKDEgLSBwKTtcbiAgICAgICAgc3dpbmdaID0ga2ljayAqIDAuMjQ7XG4gICAgICAgIHN3aW5nUGl0Y2ggPSBraWNrICogMC4yMjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBib2JZID0gTWF0aC5zaW4odGhpcy5ib2JQaGFzZSkgKiAwLjAyMiAqIChsZW4gPiAwLjAxID8gMSA6IDApO1xuICAgIGNvbnN0IGJvYlggPSBNYXRoLmNvcyh0aGlzLmJvYlBoYXNlICogMC41KSAqIDAuMDE4ICogKGxlbiA+IDAuMDEgPyAxIDogMCk7XG4gICAgdGhpcy52aWV3bW9kZWxSb290LnBvc2l0aW9uLnNldChib2JYICsgc3dpbmdYLCBib2JZICsgc3dpbmdZLCBzd2luZ1opO1xuICAgIHRoaXMudmlld21vZGVsUm9vdC5yb3RhdGlvbi5zZXQoc3dpbmdQaXRjaCwgMCwgMCk7XG5cbiAgICB0aGlzLmFwcGx5Q2FtZXJhVHJhbnNmb3JtKCk7XG4gIH1cblxuICBwdWJsaWMgYXBwbHlDYW1lcmFUcmFuc2Zvcm0oKTogdm9pZCB7XG4gICAgdGhpcy5jYW1lcmEucG9zaXRpb24uY29weSh0aGlzLnBvc2l0aW9uKTtcbiAgICB0aGlzLmNhbWVyYS5yb3RhdGlvbi55ID0gdGhpcy55YXc7XG4gICAgdGhpcy5jYW1lcmEucm90YXRpb24ueCA9IHRoaXMucGl0Y2g7XG4gICAgdGhpcy5jYW1lcmEucm90YXRpb24ueiA9IDA7XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQgeyBHTFRGTG9hZGVyIH0gZnJvbSAndGhyZWUvYWRkb25zL2xvYWRlcnMvR0xURkxvYWRlci5qcyc7XG5pbXBvcnQgeyBBVVRPTUFUSU9OUywgRmFsbGluZ0l0ZW0sIE1hdGVyaWFsRGVmIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBQSVRfUklNX1JBRElVUyA9IDEzLjU7XG5leHBvcnQgY29uc3QgUElUX0JPVFRPTV9ZID0gLTI4LjA7XG5leHBvcnQgY29uc3QgUElUX1RPUF9GSUxMX1kgPSAtMC45O1xuZXhwb3J0IGNvbnN0IFBMQVlFUl9NSU5fUkFESVVTID0gMTQuMzU7XG5leHBvcnQgY29uc3QgUExBWUVSX01BWF9SQURJVVMgPSAyNi41O1xuXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9tYXRpb25CYXkge1xuICBpbmRleDogbnVtYmVyO1xuICBhbmdsZTogbnVtYmVyO1xuICBwYWRQb3M6IFRIUkVFLlZlY3RvcjM7XG4gIGNodXRlVGlwOiBUSFJFRS5WZWN0b3IzO1xuICBpbndhcmREaXI6IFRIUkVFLlZlY3RvcjM7XG4gIG1hY2hpbmVHcm91cDogVEhSRUUuR3JvdXAgfCBudWxsO1xuICBzbGF0czogVEhSRUUuT2JqZWN0M0RbXTtcbiAgYmVhY29uTWF0OiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCB8IG51bGw7XG4gIGxldmVsOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBEdXN0UHVmZiB7XG4gIG1lc2g6IFRIUkVFLk1lc2g7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHZ6OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBhY3RpdmU6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBRdWFycnlXb3JsZCB7XG4gIHB1YmxpYyByZWFkb25seSBzY2VuZTogVEhSRUUuU2NlbmU7XG4gIHB1YmxpYyByZWFkb25seSBsb2FkZXIgPSBuZXcgR0xURkxvYWRlcigpO1xuICBwdWJsaWMgcmVhZG9ubHkgZGVza1Bvc2l0aW9uID0gbmV3IFRIUkVFLlZlY3RvcjMoNy4yLCAwLCAxNC44KTtcbiAgcHVibGljIHJlYWRvbmx5IHJlZ2lzdGVySW50ZXJhY3RNZXNoZXM6IFRIUkVFLk9iamVjdDNEW10gPSBbXTtcbiAgcHVibGljIHJlYWRvbmx5IGF1dG9tYXRpb25CYXlzOiBBdXRvbWF0aW9uQmF5W10gPSBbXTtcblxuICBwcml2YXRlIHJlYWRvbmx5IHN1bkxpZ2h0OiBUSFJFRS5EaXJlY3Rpb25hbExpZ2h0O1xuICBwcml2YXRlIHJlYWRvbmx5IGhlbWlMaWdodDogVEhSRUUuSGVtaXNwaGVyZUxpZ2h0O1xuICBwcml2YXRlIHJlYWRvbmx5IHBpdExpZ2h0OiBUSFJFRS5Qb2ludExpZ2h0O1xuICBwcml2YXRlIHJlYWRvbmx5IGNsZWFyU2t5Q29sb3IgPSBuZXcgVEhSRUUuQ29sb3IoMHg4ZWM1ZTgpO1xuICBwcml2YXRlIHJlYWRvbmx5IHJhaW5Ta3lDb2xvciA9IG5ldyBUSFJFRS5Db2xvcigweDNhNGE1Yyk7XG4gIHByaXZhdGUgcmVhZG9ubHkgY2xlYXJGb2dDb2xvciA9IG5ldyBUSFJFRS5Db2xvcigweGM4ZDhlNCk7XG4gIHByaXZhdGUgcmVhZG9ubHkgcmFpbkZvZ0NvbG9yID0gbmV3IFRIUkVFLkNvbG9yKDB4MzQ0MzU0KTtcblxuICBwcml2YXRlIGdyb3VuZE1hdCE6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICBwcml2YXRlIHBpdFdhbGxNYXQhOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbDtcbiAgcHJpdmF0ZSBmaWxsTW91bmQhOiBUSFJFRS5NZXNoO1xuICBwcml2YXRlIGZpbGxNb3VuZE1hdCE6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICBwcml2YXRlIGNvbnZleW9yVGVtcGxhdGU6IFRIUkVFLkdyb3VwIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmVnaXN0ZXJMZWRNYXQ6IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmVnaXN0ZXJQdWxzZSA9IDA7XG5cbiAgLy8gRmFsbGluZyBpdGVtIG1lc2ggcG9vbFxuICBwcml2YXRlIHJlYWRvbmx5IGl0ZW1Qb29sOiBUSFJFRS5NZXNoW10gPSBbXTtcbiAgcHJpdmF0ZSByZWFkb25seSBzaGFwZUdlb3M6IFJlY29yZDxNYXRlcmlhbERlZlsnc2hhcGUnXSwgVEhSRUUuQnVmZmVyR2VvbWV0cnk+O1xuICBwcml2YXRlIHJlYWRvbmx5IHNoYXBlTWF0cyA9IG5ldyBNYXA8c3RyaW5nLCBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbD4oKTtcblxuICAvLyBEdXN0IGltcGFjdCBwdWZmc1xuICBwcml2YXRlIHJlYWRvbmx5IGR1c3RQdWZmczogRHVzdFB1ZmZbXSA9IFtdO1xuXG4gIC8vIFJhaW4gc3RyZWFrc1xuICBwcml2YXRlIHJhaW5MaW5lcyE6IFRIUkVFLkxpbmVTZWdtZW50cztcbiAgcHJpdmF0ZSByYWluUG9zaXRpb25zITogRmxvYXQzMkFycmF5O1xuICBwcml2YXRlIHJlYWRvbmx5IHJhaW5Db3VudCA9IDEyMDA7XG4gIHByaXZhdGUgcmFpblZpc3VhbEJsZW5kID0gMDtcblxuICBjb25zdHJ1Y3RvcihzY2VuZTogVEhSRUUuU2NlbmUpIHtcbiAgICB0aGlzLnNjZW5lID0gc2NlbmU7XG4gICAgdGhpcy5zY2VuZS5iYWNrZ3JvdW5kID0gdGhpcy5jbGVhclNreUNvbG9yLmNsb25lKCk7XG4gICAgdGhpcy5zY2VuZS5mb2cgPSBuZXcgVEhSRUUuRm9nRXhwMih0aGlzLmNsZWFyRm9nQ29sb3IuZ2V0SGV4KCksIDAuMDExNSk7XG5cbiAgICAvLyBQaHlzaWNhbCBsaWdodGluZzogSGVtaXNwaGVyZSBmaWxsICsgY3Jpc3Agc2hhZG93LWNhc3RpbmcgRGlyZWN0aW9uYWwgc3VuICsgcGl0IGRlcHRoIGZpbGxcbiAgICB0aGlzLmhlbWlMaWdodCA9IG5ldyBUSFJFRS5IZW1pc3BoZXJlTGlnaHQoMHhkOWYwZmYsIDB4OGI2YjRhLCAxLjU1KTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLmhlbWlMaWdodCk7XG5cbiAgICB0aGlzLnN1bkxpZ2h0ID0gbmV3IFRIUkVFLkRpcmVjdGlvbmFsTGlnaHQoMHhmZmYxZDYsIDIuOCk7XG4gICAgdGhpcy5zdW5MaWdodC5wb3NpdGlvbi5zZXQoMjYsIDQyLCAyMik7XG4gICAgdGhpcy5zdW5MaWdodC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLnN1bkxpZ2h0LnNoYWRvdy5tYXBTaXplLnNldCgyMDQ4LCAyMDQ4KTtcbiAgICB0aGlzLnN1bkxpZ2h0LnNoYWRvdy5jYW1lcmEubmVhciA9IDU7XG4gICAgdGhpcy5zdW5MaWdodC5zaGFkb3cuY2FtZXJhLmZhciA9IDExMDtcbiAgICBjb25zdCBkID0gMzI7XG4gICAgdGhpcy5zdW5MaWdodC5zaGFkb3cuY2FtZXJhLmxlZnQgPSAtZDtcbiAgICB0aGlzLnN1bkxpZ2h0LnNoYWRvdy5jYW1lcmEucmlnaHQgPSBkO1xuICAgIHRoaXMuc3VuTGlnaHQuc2hhZG93LmNhbWVyYS50b3AgPSBkO1xuICAgIHRoaXMuc3VuTGlnaHQuc2hhZG93LmNhbWVyYS5ib3R0b20gPSAtZDtcbiAgICB0aGlzLnN1bkxpZ2h0LnNoYWRvdy5iaWFzID0gLTAuMDAwNTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnN1bkxpZ2h0KTtcblxuICAgIC8vIFN1YnRsZSB3YXJtIGJvdW5jZSBsaWdodCBpbnNpZGUgdGhlIHBpdCBzbyB0aGUgYm90dG9tIHN0cmF0YSBhbmQgZmlsbCBtb3VuZCBzdGF5IHJlYWRhYmxlXG4gICAgdGhpcy5waXRMaWdodCA9IG5ldyBUSFJFRS5Qb2ludExpZ2h0KDB4ZmZkMjk5LCAxNDAsIDUyLCAxLjYpO1xuICAgIHRoaXMucGl0TGlnaHQucG9zaXRpb24uc2V0KDAsIC02LCAwKTtcbiAgICB0aGlzLnNjZW5lLmFkZCh0aGlzLnBpdExpZ2h0KTtcblxuICAgIHRoaXMuc2hhcGVHZW9zID0ge1xuICAgICAgY2xvZDogbmV3IFRIUkVFLkRvZGVjYWhlZHJvbkdlb21ldHJ5KDAuNTUsIDApLFxuICAgICAgZ3JhdmVsOiBuZXcgVEhSRUUuSWNvc2FoZWRyb25HZW9tZXRyeSgwLjQ4LCAwKSxcbiAgICAgIHJvY2s6IG5ldyBUSFJFRS5Eb2RlY2FoZWRyb25HZW9tZXRyeSgwLjY1LCAwKSxcbiAgICAgIGdpcmRlcjogbmV3IFRIUkVFLkJveEdlb21ldHJ5KDEuMzUsIDAuMjgsIDAuMzQpLFxuICAgICAgc2xhYjogbmV3IFRIUkVFLkJveEdlb21ldHJ5KDEuMDUsIDAuMzIsIDAuODUpLFxuICAgICAgb3JlOiBuZXcgVEhSRUUuT2N0YWhlZHJvbkdlb21ldHJ5KDAuNjgsIDApLFxuICAgIH07XG5cbiAgICB0aGlzLmJ1aWxkVGVycmFpbkFuZFBpdCgpO1xuICAgIHRoaXMuYnVpbGRSaW1Qcm9wc0FuZE1lc2FzKCk7XG4gICAgdGhpcy5pbml0QXV0b21hdGlvbkJheXMoKTtcbiAgICB0aGlzLmluaXRJdGVtUG9vbCgpO1xuICAgIHRoaXMuaW5pdER1c3RQb29sKCk7XG4gICAgdGhpcy5pbml0UmFpblN5c3RlbSgpO1xuICAgIHRoaXMubG9hZEhlcm9Nb2RlbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFRleHR1cmUocGF0aDogc3RyaW5nLCByZXBlYXRYOiBudW1iZXIsIHJlcGVhdFk6IG51bWJlciwgaXNDb2xvcjogYm9vbGVhbik6IFRIUkVFLlRleHR1cmUge1xuICAgIGNvbnN0IHRleCA9IG5ldyBUSFJFRS5UZXh0dXJlTG9hZGVyKCkubG9hZChwYXRoKTtcbiAgICB0ZXgud3JhcFMgPSBUSFJFRS5SZXBlYXRXcmFwcGluZztcbiAgICB0ZXgud3JhcFQgPSBUSFJFRS5SZXBlYXRXcmFwcGluZztcbiAgICB0ZXgucmVwZWF0LnNldChyZXBlYXRYLCByZXBlYXRZKTtcbiAgICB0ZXguY29sb3JTcGFjZSA9IGlzQ29sb3IgPyBUSFJFRS5TUkdCQ29sb3JTcGFjZSA6IFRIUkVFLk5vQ29sb3JTcGFjZTtcbiAgICByZXR1cm4gdGV4O1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFRlcnJhaW5BbmRQaXQoKTogdm9pZCB7XG4gICAgY29uc3QgZ3JvdW5kQ29sb3IgPSB0aGlzLmxvYWRUZXh0dXJlKCdhc3NldHMvdGV4dHVyZXMvcXVhcnJ5X2dyb3VuZC5wbmcnLCAxLCAxLCB0cnVlKTtcbiAgICBjb25zdCBncm91bmROb3JtID0gdGhpcy5sb2FkVGV4dHVyZSgnYXNzZXRzL3RleHR1cmVzL3F1YXJyeV9ncm91bmRfbm9ybWFsLnBuZycsIDEsIDEsIGZhbHNlKTtcbiAgICBjb25zdCBncm91bmRSb3VnaCA9IHRoaXMubG9hZFRleHR1cmUoJ2Fzc2V0cy90ZXh0dXJlcy9xdWFycnlfZ3JvdW5kX3JvdWdobmVzcy5wbmcnLCAxLCAxLCBmYWxzZSk7XG5cbiAgICB0aGlzLmdyb3VuZE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7XG4gICAgICBtYXA6IGdyb3VuZENvbG9yLFxuICAgICAgbm9ybWFsTWFwOiBncm91bmROb3JtLFxuICAgICAgbm9ybWFsU2NhbGU6IG5ldyBUSFJFRS5WZWN0b3IyKDAuNzUsIDAuNzUpLFxuICAgICAgcm91Z2huZXNzTWFwOiBncm91bmRSb3VnaCxcbiAgICAgIHJvdWdobmVzczogMC44OCxcbiAgICAgIG1ldGFsbmVzczogMC4wNSxcbiAgICB9KTtcblxuICAgIC8vIE91dGVyIHF1YXJyeSBncm91bmQgcGxhbmUgd2l0aCBjaXJjdWxhciBob2xlIGZvciB0aGUgcGl0XG4gICAgY29uc3Qgb3V0ZXJHZW8gPSBuZXcgVEhSRUUuUmluZ0dlb21ldHJ5KFBJVF9SSU1fUkFESVVTLCA4OCwgNDgsIDYpO1xuICAgIG91dGVyR2VvLnJvdGF0ZVgoLU1hdGguUEkgLyAyKTtcbiAgICAvLyBSZW1hcCBVVnMgdG8gd29ybGQgWFogZm9yIGNsZWFuIG9yZ2FuaWMgdGlsaW5nICh+OC4zbSBwZXIgdGlsZSlcbiAgICBjb25zdCBwb3MgPSBvdXRlckdlby5hdHRyaWJ1dGVzLnBvc2l0aW9uO1xuICAgIGNvbnN0IHV2ID0gb3V0ZXJHZW8uYXR0cmlidXRlcy51djtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHBvcy5jb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gcG9zLmdldFgoaSk7XG4gICAgICBjb25zdCB6ID0gcG9zLmdldFooaSk7XG4gICAgICB1di5zZXRYWShpLCB4ICogMC4xMiwgeiAqIDAuMTIpO1xuICAgICAgLy8gU2xpZ2h0IGdlbnRsZSBvdXRlciBxdWFycnkgdW5kdWxhdGlvbiBmYXIgZnJvbSB0aGUgcmltXG4gICAgICBjb25zdCByID0gTWF0aC5oeXBvdCh4LCB6KTtcbiAgICAgIGlmIChyID4gMjkpIHtcbiAgICAgICAgY29uc3QgaGlsbCA9IE1hdGguc2luKHggKiAwLjA3KSAqIE1hdGguY29zKHogKiAwLjA3KSAqIDIuMiArICgociAtIDI5KSAqIDAuMTQpO1xuICAgICAgICBwb3Muc2V0WShpLCBoaWxsKTtcbiAgICAgIH1cbiAgICB9XG4gICAgb3V0ZXJHZW8uY29tcHV0ZVZlcnRleE5vcm1hbHMoKTtcbiAgICBjb25zdCBvdXRlck1lc2ggPSBuZXcgVEhSRUUuTWVzaChvdXRlckdlbywgdGhpcy5ncm91bmRNYXQpO1xuICAgIG91dGVyTWVzaC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLnNjZW5lLmFkZChvdXRlck1lc2gpO1xuXG4gICAgLy8gTWFzc2l2ZSBQaXQgV2FsbHMgKHRlcnJhY2VkIHN0ZXBwZWQgY3lsaW5kZXIgZGVzY2VuZGluZyB0byBQSVRfQk9UVE9NX1kpXG4gICAgY29uc3Qgcm9ja0NvbG9yID0gdGhpcy5sb2FkVGV4dHVyZSgnYXNzZXRzL3RleHR1cmVzL3BpdF9yb2NrLnBuZycsIDgsIDQsIHRydWUpO1xuICAgIGNvbnN0IHJvY2tOb3JtID0gdGhpcy5sb2FkVGV4dHVyZSgnYXNzZXRzL3RleHR1cmVzL3BpdF9yb2NrX25vcm1hbC5wbmcnLCA4LCA0LCBmYWxzZSk7XG4gICAgY29uc3Qgcm9ja1JvdWdoID0gdGhpcy5sb2FkVGV4dHVyZSgnYXNzZXRzL3RleHR1cmVzL3BpdF9yb2NrX3JvdWdobmVzcy5wbmcnLCA4LCA0LCBmYWxzZSk7XG5cbiAgICB0aGlzLnBpdFdhbGxNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgbWFwOiByb2NrQ29sb3IsXG4gICAgICBub3JtYWxNYXA6IHJvY2tOb3JtLFxuICAgICAgbm9ybWFsU2NhbGU6IG5ldyBUSFJFRS5WZWN0b3IyKDEuMSwgMS4xKSxcbiAgICAgIHJvdWdobmVzc01hcDogcm9ja1JvdWdoLFxuICAgICAgcm91Z2huZXNzOiAwLjksXG4gICAgICBtZXRhbG5lc3M6IDAuMDUsXG4gICAgICBzaWRlOiBUSFJFRS5CYWNrU2lkZSxcbiAgICB9KTtcblxuICAgIGNvbnN0IHBpdERlcHRoID0gTWF0aC5hYnMoUElUX0JPVFRPTV9ZKSArIDI7XG4gICAgY29uc3Qgd2FsbEdlbyA9IG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KFBJVF9SSU1fUkFESVVTLCBQSVRfUklNX1JBRElVUyAqIDAuNzgsIHBpdERlcHRoLCAzMiwgMTIsIHRydWUpO1xuICAgIGNvbnN0IHdQb3MgPSB3YWxsR2VvLmF0dHJpYnV0ZXMucG9zaXRpb247XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB3UG9zLmNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHggPSB3UG9zLmdldFgoaSk7XG4gICAgICBjb25zdCB5ID0gd1Bvcy5nZXRZKGkpO1xuICAgICAgY29uc3QgeiA9IHdQb3MuZ2V0WihpKTtcbiAgICAgIGNvbnN0IGFuZyA9IE1hdGguYXRhbjIoeiwgeCk7XG4gICAgICAvLyBTdGVwcGVkIHF1YXJyeSB0ZXJyYWNlIGxlZGdlcyArIHJvY2t5IGlycmVndWxhcml0eVxuICAgICAgY29uc3Qgc3RlcCA9IE1hdGguc2luKHkgKiAwLjY1KSAqIDAuNDI7XG4gICAgICBjb25zdCBjcmFnID0gTWF0aC5zaW4oYW5nICogNyArIHkgKiAwLjMpICogMC4zNSArIE1hdGguY29zKGFuZyAqIDEzKSAqIDAuMTg7XG4gICAgICBjb25zdCByID0gTWF0aC5oeXBvdCh4LCB6KTtcbiAgICAgIGNvbnN0IHNjYWxlID0gKHIgKyBzdGVwICsgY3JhZykgLyBNYXRoLm1heChyLCAwLjAwMSk7XG4gICAgICB3UG9zLnNldFgoaSwgeCAqIHNjYWxlKTtcbiAgICAgIHdQb3Muc2V0WihpLCB6ICogc2NhbGUpO1xuICAgIH1cbiAgICB3YWxsR2VvLmNvbXB1dGVWZXJ0ZXhOb3JtYWxzKCk7XG4gICAgY29uc3QgcGl0V2FsbCA9IG5ldyBUSFJFRS5NZXNoKHdhbGxHZW8sIHRoaXMucGl0V2FsbE1hdCk7XG4gICAgcGl0V2FsbC5wb3NpdGlvbi55ID0gLXBpdERlcHRoICogMC41ICsgMC4xO1xuICAgIHBpdFdhbGwucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5zY2VuZS5hZGQocGl0V2FsbCk7XG5cbiAgICAvLyBUaGljayBjb25jcmV0ZS9zdG9uZSByaW0gY29sbGFyIGxpcCBhcm91bmQgdGhlIHBpdCBlZGdlXG4gICAgY29uc3QgbWV0YWxUZXggPSB0aGlzLmxvYWRUZXh0dXJlKCdhc3NldHMvdGV4dHVyZXMvaW5kdXN0cmlhbF9tZXRhbC5wbmcnLCAxMiwgMSwgdHJ1ZSk7XG4gICAgY29uc3QgcmltTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIG1hcDogbWV0YWxUZXgsXG4gICAgICBjb2xvcjogMHhkOWE3NDIsXG4gICAgICByb3VnaG5lc3M6IDAuNjUsXG4gICAgICBtZXRhbG5lc3M6IDAuMzUsXG4gICAgfSk7XG4gICAgY29uc3QgcmltQ29sbGFyID0gbmV3IFRIUkVFLk1lc2goXG4gICAgICBuZXcgVEhSRUUuVG9ydXNHZW9tZXRyeShQSVRfUklNX1JBRElVUyArIDAuMTgsIDAuMzIsIDgsIDQwKSxcbiAgICAgIHJpbU1hdFxuICAgICk7XG4gICAgcmltQ29sbGFyLnJvdGF0aW9uLnggPSBNYXRoLlBJIC8gMjtcbiAgICByaW1Db2xsYXIucG9zaXRpb24ueSA9IDAuMDg7XG4gICAgcmltQ29sbGFyLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHJpbUNvbGxhci5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICB0aGlzLnNjZW5lLmFkZChyaW1Db2xsYXIpO1xuXG4gICAgLy8gRHluYW1pYyBSaXNpbmcgUGl0IEZpbGwgTW91bmRcbiAgICBjb25zdCBmaWxsVGV4ID0gdGhpcy5sb2FkVGV4dHVyZSgnYXNzZXRzL3RleHR1cmVzL3BpdF9maWxsLnBuZycsIDQsIDQsIHRydWUpO1xuICAgIHRoaXMuZmlsbE1vdW5kTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHtcbiAgICAgIG1hcDogZmlsbFRleCxcbiAgICAgIHJvdWdobmVzczogMC45MixcbiAgICAgIG1ldGFsbmVzczogMC4wNixcbiAgICB9KTtcbiAgICBjb25zdCBtb3VuZEdlbyA9IG5ldyBUSFJFRS5DeWxpbmRlckdlb21ldHJ5KFBJVF9SSU1fUkFESVVTICogMC45NiwgUElUX1JJTV9SQURJVVMgKiAwLjk2LCAzLjAsIDI4LCAzKTtcbiAgICBjb25zdCBtUG9zID0gbW91bmRHZW8uYXR0cmlidXRlcy5wb3NpdGlvbjtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IG1Qb3MuY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgeSA9IG1Qb3MuZ2V0WShpKTtcbiAgICAgIGlmICh5ID4gMCkge1xuICAgICAgICBjb25zdCB4ID0gbVBvcy5nZXRYKGkpO1xuICAgICAgICBjb25zdCB6ID0gbVBvcy5nZXRaKGkpO1xuICAgICAgICBjb25zdCByID0gTWF0aC5oeXBvdCh4LCB6KTtcbiAgICAgICAgY29uc3QgZG9tZSA9IE1hdGgubWF4KDAsIDEgLSAociAvIFBJVF9SSU1fUkFESVVTKSAqKiAyKSAqIDEuNjU7XG4gICAgICAgIGNvbnN0IGx1bXBzID0gTWF0aC5zaW4oeCAqIDAuOSkgKiBNYXRoLmNvcyh6ICogMC45KSAqIDAuNDIgKyBNYXRoLnNpbih4ICogMi4xICsgeiAqIDEuNykgKiAwLjE4O1xuICAgICAgICBtUG9zLnNldFkoaSwgeSArIGRvbWUgKyBsdW1wcyk7XG4gICAgICB9XG4gICAgfVxuICAgIG1vdW5kR2VvLmNvbXB1dGVWZXJ0ZXhOb3JtYWxzKCk7XG4gICAgdGhpcy5maWxsTW91bmQgPSBuZXcgVEhSRUUuTWVzaChtb3VuZEdlbywgdGhpcy5maWxsTW91bmRNYXQpO1xuICAgIHRoaXMuZmlsbE1vdW5kLnBvc2l0aW9uLnkgPSBQSVRfQk9UVE9NX1kgLSAxLjU7XG4gICAgdGhpcy5maWxsTW91bmQucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5maWxsTW91bmQpO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZFJpbVByb3BzQW5kTWVzYXMoKTogdm9pZCB7XG4gICAgY29uc3QgcG9zdE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweGYwYTgxZSwgcm91Z2huZXNzOiAwLjU1LCBtZXRhbG5lc3M6IDAuMjUgfSk7XG4gICAgY29uc3QgZGFya1N0ZWVsID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4MmEzMzNkLCByb3VnaG5lc3M6IDAuNSwgbWV0YWxuZXNzOiAwLjcgfSk7XG4gICAgY29uc3QgbGFtcEdsb3cgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4ZmZmNWQ2LFxuICAgICAgZW1pc3NpdmU6IDB4ZmZlNDllLFxuICAgICAgZW1pc3NpdmVJbnRlbnNpdHk6IDIuMixcbiAgICAgIHJvdWdobmVzczogMC4yLFxuICAgIH0pO1xuXG4gICAgLy8gUmltIGJvbGxhcmQgcG9zdHMgKGxlYXZpbmcgb3BlbiBkdW1waW5nIHpvbmVzLCBlc3BlY2lhbGx5IGluIGZyb250IG9mIHNwYXduKVxuICAgIGNvbnN0IHBvc3RHZW8gPSBuZXcgVEhSRUUuQ3lsaW5kZXJHZW9tZXRyeSgwLjExLCAwLjEzLCAxLjA1LCA4KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI0OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChpIC8gMjQpICogTWF0aC5QSSAqIDI7XG4gICAgICAvLyBTa2lwIGRpcmVjdGx5IGluIGZyb250IG9mIHBsYXllciBzcGF3biAoK1osIGFuZyB+IFBJLzIpXG4gICAgICBjb25zdCBkZWcgPSAoKGFuZyAqIDE4MCkgLyBNYXRoLlBJICsgMzYwKSAlIDM2MDtcbiAgICAgIGlmIChkZWcgPiA3MiAmJiBkZWcgPCAxMTIpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgciA9IFBJVF9SSU1fUkFESVVTICsgMC41NTtcbiAgICAgIGNvbnN0IHBvc3QgPSBuZXcgVEhSRUUuTWVzaChwb3N0R2VvLCBwb3N0TWF0KTtcbiAgICAgIHBvc3QucG9zaXRpb24uc2V0KE1hdGguY29zKGFuZykgKiByLCAwLjUyLCBNYXRoLnNpbihhbmcpICogcik7XG4gICAgICBwb3N0LmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgcG9zdC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2NlbmUuYWRkKHBvc3QpO1xuICAgIH1cblxuICAgIC8vIDQgVGFsbCBRdWFycnkgRmxvb2RsaWdodCBUb3dlcnMgYXJvdW5kIHRoZSBvdXRlciBwZXJpbWV0ZXJcbiAgICBjb25zdCBwb2xlR2VvID0gbmV3IFRIUkVFLkN5bGluZGVyR2VvbWV0cnkoMC4xNCwgMC4yMiwgOS41LCA4KTtcbiAgICBjb25zdCBoZWFkR2VvID0gbmV3IFRIUkVFLkJveEdlb21ldHJ5KDEuNCwgMC40NSwgMC41NSk7XG4gICAgY29uc3QgYnVsYkdlbyA9IG5ldyBUSFJFRS5Cb3hHZW9tZXRyeSgxLjE1LCAwLjI2LCAwLjEyKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gTWF0aC5QSSAqIDAuMzQgKyBpICogKE1hdGguUEkgLyAyKTtcbiAgICAgIGNvbnN0IHIgPSAyNC4wO1xuICAgICAgY29uc3QgdG93ZXIgPSBuZXcgVEhSRUUuR3JvdXAoKTtcbiAgICAgIHRvd2VyLnBvc2l0aW9uLnNldChNYXRoLmNvcyhhbmcpICogciwgMCwgTWF0aC5zaW4oYW5nKSAqIHIpO1xuICAgICAgdG93ZXIubG9va0F0KDAsIDAsIDApO1xuXG4gICAgICBjb25zdCBwb2xlID0gbmV3IFRIUkVFLk1lc2gocG9sZUdlbywgZGFya1N0ZWVsKTtcbiAgICAgIHBvbGUucG9zaXRpb24ueSA9IDQuNzU7XG4gICAgICBwb2xlLmNhc3RTaGFkb3cgPSB0cnVlO1xuICAgICAgdG93ZXIuYWRkKHBvbGUpO1xuXG4gICAgICBjb25zdCBoZWFkID0gbmV3IFRIUkVFLk1lc2goaGVhZEdlbywgZGFya1N0ZWVsKTtcbiAgICAgIGhlYWQucG9zaXRpb24uc2V0KDAsIDkuNSwgMC4zNSk7XG4gICAgICBoZWFkLnJvdGF0aW9uLnggPSAwLjQ1O1xuICAgICAgdG93ZXIuYWRkKGhlYWQpO1xuXG4gICAgICBjb25zdCBidWxiID0gbmV3IFRIUkVFLk1lc2goYnVsYkdlbywgbGFtcEdsb3cpO1xuICAgICAgYnVsYi5wb3NpdGlvbi5zZXQoMCwgOS4zOCwgMC42Mik7XG4gICAgICBidWxiLnJvdGF0aW9uLnggPSAwLjQ1O1xuICAgICAgdG93ZXIuYWRkKGJ1bGIpO1xuXG4gICAgICB0aGlzLnNjZW5lLmFkZCh0b3dlcik7XG4gICAgfVxuXG4gICAgLy8gTWF0ZXJpYWwgU3VwcGx5IFBpbGUgdG8gbGVmdCBvZiBzcGF3biAoLTYuOCwgMCwgMTYuNSlcbiAgICBjb25zdCBzdXBwbHlHcm91cCA9IG5ldyBUSFJFRS5Hcm91cCgpO1xuICAgIHN1cHBseUdyb3VwLnBvc2l0aW9uLnNldCgtNi44LCAwLCAxNi4yKTtcbiAgICBjb25zdCBkaXJ0UGlsZSA9IG5ldyBUSFJFRS5NZXNoKFxuICAgICAgbmV3IFRIUkVFLkNvbmVHZW9tZXRyeSgyLjYsIDEuODUsIDkpLFxuICAgICAgbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4N2I1MjMwLCByb3VnaG5lc3M6IDAuOTQgfSlcbiAgICApO1xuICAgIGRpcnRQaWxlLnBvc2l0aW9uLnkgPSAwLjk7XG4gICAgZGlydFBpbGUuY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgZGlydFBpbGUucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgc3VwcGx5R3JvdXAuYWRkKGRpcnRQaWxlKTtcblxuICAgIGNvbnN0IGdyYXZlbFBpbGUgPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgIG5ldyBUSFJFRS5Db25lR2VvbWV0cnkoMi4wLCAxLjQ1LCA4KSxcbiAgICAgIG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDhkOTQ5Yywgcm91Z2huZXNzOiAwLjkgfSlcbiAgICApO1xuICAgIGdyYXZlbFBpbGUucG9zaXRpb24uc2V0KC0yLjMsIDAuNywgLTEuMik7XG4gICAgZ3JhdmVsUGlsZS5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICBncmF2ZWxQaWxlLnJlY2VpdmVTaGFkb3cgPSB0cnVlO1xuICAgIHN1cHBseUdyb3VwLmFkZChncmF2ZWxQaWxlKTtcbiAgICB0aGlzLnNjZW5lLmFkZChzdXBwbHlHcm91cCk7XG5cbiAgICAvLyBEaXN0YW50IGxvdy1wb2x5IHF1YXJyeSBjbGlmZnMgLyBib3VsZGVycyBmcmFtaW5nIHRoZSBob3Jpem9uXG4gICAgY29uc3QgYm91bGRlckdlbyA9IG5ldyBUSFJFRS5Eb2RlY2FoZWRyb25HZW9tZXRyeSgxLCAwKTtcbiAgICBjb25zdCBib3VsZGVyTWF0ID0gbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4OGY3MTUzLCByb3VnaG5lc3M6IDAuOTIgfSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyMjsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoaSAvIDIyKSAqIE1hdGguUEkgKiAyICsgMC4xMjtcbiAgICAgIGNvbnN0IGRpc3QgPSAzNiArIChpICUgNCkgKiA3LjU7XG4gICAgICBjb25zdCByb2NrID0gbmV3IFRIUkVFLk1lc2goYm91bGRlckdlbywgYm91bGRlck1hdCk7XG4gICAgICBjb25zdCBzeCA9IDMuNSArIChpICUgMykgKiAyLjQ7XG4gICAgICBjb25zdCBzeSA9IDIuNiArICgoaSAqIDcpICUgNSkgKiAxLjU7XG4gICAgICBjb25zdCBzeiA9IDMuMiArICgoaSAqIDMpICUgNCkgKiAyLjA7XG4gICAgICByb2NrLnNjYWxlLnNldChzeCwgc3ksIHN6KTtcbiAgICAgIHJvY2sucG9zaXRpb24uc2V0KE1hdGguY29zKGFuZykgKiBkaXN0LCBzeSAqIDAuNDIsIE1hdGguc2luKGFuZykgKiBkaXN0KTtcbiAgICAgIHJvY2sucm90YXRpb24uc2V0KGkgKiAwLjQsIGkgKiAxLjEsIDApO1xuICAgICAgcm9jay5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2NlbmUuYWRkKHJvY2spO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaW5pdEF1dG9tYXRpb25CYXlzKCk6IHZvaWQge1xuICAgIC8vIFBsYWNlIDYgYmF5cyBldmVubHkgYXJvdW5kIHRoZSBwaXQgcmltLCBrZWVwaW5nICtaIChhbmcgfiBQSS8yKSBvcGVuIGZvciBwbGF5ZXIgJiBkZXNrXG4gICAgY29uc3QgYmF5QW5nbGVzID0gW1xuICAgICAgLU1hdGguUEkgKiAwLjUsICAgICAgICAvLyBOb3J0aCAoZGlyZWN0bHkgYWNyb3NzIHBpdCBmcm9tIHNwYXduIFx1MjAxNCB2ZXJ5IHZpc2libGUhKVxuICAgICAgLU1hdGguUEkgKiAwLjE4LCAgICAgICAvLyBOb3J0aC1FYXN0XG4gICAgICAtTWF0aC5QSSAqIDAuODIsICAgICAgIC8vIE5vcnRoLVdlc3RcbiAgICAgIE1hdGguUEkgKiAwLjA4LCAgICAgICAgLy8gRWFzdFxuICAgICAgTWF0aC5QSSAqIDAuOTIsICAgICAgICAvLyBXZXN0XG4gICAgICAtTWF0aC5QSSAqIDAuMzQsICAgICAgIC8vIE5vcnRoLU5vcnRoLUVhc3RcbiAgICBdO1xuXG4gICAgY29uc3QgcGFkR2VvID0gbmV3IFRIUkVFLkJveEdlb21ldHJ5KDIuNiwgMC4xNCwgMy44KTtcbiAgICBjb25zdCBwYWRNYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoeyBjb2xvcjogMHgzOTQzNGQsIHJvdWdobmVzczogMC44NSwgbWV0YWxuZXNzOiAwLjI1IH0pO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBBVVRPTUFUSU9OUy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gYmF5QW5nbGVzW2ldO1xuICAgICAgY29uc3QgcGFkUmFkaXVzID0gUElUX1JJTV9SQURJVVMgKyAyLjE7XG4gICAgICBjb25zdCBwYWRQb3MgPSBuZXcgVEhSRUUuVmVjdG9yMyhNYXRoLmNvcyhhbmcpICogcGFkUmFkaXVzLCAwLCBNYXRoLnNpbihhbmcpICogcGFkUmFkaXVzKTtcbiAgICAgIGNvbnN0IGlud2FyZERpciA9IG5ldyBUSFJFRS5WZWN0b3IzKC1NYXRoLmNvcyhhbmcpLCAwLCAtTWF0aC5zaW4oYW5nKSkubm9ybWFsaXplKCk7XG4gICAgICBjb25zdCBjaHV0ZVRpcCA9IG5ldyBUSFJFRS5WZWN0b3IzKFxuICAgICAgICBNYXRoLmNvcyhhbmcpICogKFBJVF9SSU1fUkFESVVTIC0gMC42NSksXG4gICAgICAgIDEuNzUsXG4gICAgICAgIE1hdGguc2luKGFuZykgKiAoUElUX1JJTV9SQURJVVMgLSAwLjY1KVxuICAgICAgKTtcblxuICAgICAgLy8gQ29uY3JldGUgZm91bmRhdGlvbiBwYWQgd2l0aCBzdWJ0bGUgYWNjZW50IHRyaW1cbiAgICAgIGNvbnN0IHBhZCA9IG5ldyBUSFJFRS5NZXNoKHBhZEdlbywgcGFkTWF0KTtcbiAgICAgIHBhZC5wb3NpdGlvbi5zZXQocGFkUG9zLngsIDAuMDcsIHBhZFBvcy56KTtcbiAgICAgIHBhZC5sb29rQXQoMCwgMC4wNywgMCk7XG4gICAgICBwYWQucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICB0aGlzLnNjZW5lLmFkZChwYWQpO1xuXG4gICAgICB0aGlzLmF1dG9tYXRpb25CYXlzLnB1c2goe1xuICAgICAgICBpbmRleDogaSxcbiAgICAgICAgYW5nbGU6IGFuZyxcbiAgICAgICAgcGFkUG9zLFxuICAgICAgICBjaHV0ZVRpcCxcbiAgICAgICAgaW53YXJkRGlyLFxuICAgICAgICBtYWNoaW5lR3JvdXA6IG51bGwsXG4gICAgICAgIHNsYXRzOiBbXSxcbiAgICAgICAgYmVhY29uTWF0OiBudWxsLFxuICAgICAgICBsZXZlbDogMCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbG9hZEhlcm9Nb2RlbHMoKTogdm9pZCB7XG4gICAgLy8gTG9hZCBwaHlzaWNhbCBvcGVyYXRvciBkZXNrICsgY2FzaCByZWdpc3RlciBHTEJcbiAgICB0aGlzLmxvYWRlci5sb2FkKFxuICAgICAgJ2Fzc2V0cy9tb2RlbHMvY2FzaF9yZWdpc3Rlcl9kZXNrLmdsYicsXG4gICAgICAoZ2x0ZikgPT4ge1xuICAgICAgICBjb25zdCByb290ID0gZ2x0Zi5zY2VuZTtcbiAgICAgICAgcm9vdC5wb3NpdGlvbi5jb3B5KHRoaXMuZGVza1Bvc2l0aW9uKTtcbiAgICAgICAgLy8gRmFjZSBzbGlnaHRseSB0b3dhcmQgc3Bhd24gJiBwaXQgZWRnZVxuICAgICAgICByb290LnJvdGF0aW9uLnkgPSAtMC41MjtcbiAgICAgICAgcm9vdC5zY2FsZS5zZXRTY2FsYXIoMS4xOCk7XG4gICAgICAgIHJvb3QudHJhdmVyc2UoKGNoaWxkKSA9PiB7XG4gICAgICAgICAgaWYgKGNoaWxkIGluc3RhbmNlb2YgVEhSRUUuTWVzaCkge1xuICAgICAgICAgICAgY2hpbGQuY2FzdFNoYWRvdyA9IHRydWU7XG4gICAgICAgICAgICBjaGlsZC5yZWNlaXZlU2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgICAgIHRoaXMucmVnaXN0ZXJJbnRlcmFjdE1lc2hlcy5wdXNoKGNoaWxkKTtcbiAgICAgICAgICAgIGNvbnN0IG1hdCA9IGNoaWxkLm1hdGVyaWFsIGFzIFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsO1xuICAgICAgICAgICAgaWYgKG1hdCAmJiBtYXQubmFtZSA9PT0gJ0xFRFNjcmVlbicpIHtcbiAgICAgICAgICAgICAgdGhpcy5yZWdpc3RlckxlZE1hdCA9IG1hdDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLnNjZW5lLmFkZChyb290KTtcbiAgICAgIH0sXG4gICAgICB1bmRlZmluZWQsXG4gICAgICAoKSA9PiB7XG4gICAgICAgIC8vIEZhbGxiYWNrIHBsYWNlaG9sZGVyIGlmIEdMQiBmYWlsc1xuICAgICAgICBjb25zdCBib3ggPSBuZXcgVEhSRUUuTWVzaChcbiAgICAgICAgICBuZXcgVEhSRUUuQm94R2VvbWV0cnkoMi4yLCAxLjIsIDEuMiksXG4gICAgICAgICAgbmV3IFRIUkVFLk1lc2hTdGFuZGFyZE1hdGVyaWFsKHsgY29sb3I6IDB4NmI0NDIzIH0pXG4gICAgICAgICk7XG4gICAgICAgIGJveC5wb3NpdGlvbi5zZXQodGhpcy5kZXNrUG9zaXRpb24ueCwgMC42LCB0aGlzLmRlc2tQb3NpdGlvbi56KTtcbiAgICAgICAgdGhpcy5yZWdpc3RlckludGVyYWN0TWVzaGVzLnB1c2goYm94KTtcbiAgICAgICAgdGhpcy5zY2VuZS5hZGQoYm94KTtcbiAgICAgIH1cbiAgICApO1xuXG4gICAgLy8gTG9hZCBjb252ZXlvciBkcm9wcGVyIHRlbXBsYXRlIGZvciBhdXRvbWF0aW9uIGJheXNcbiAgICB0aGlzLmxvYWRlci5sb2FkKCdhc3NldHMvbW9kZWxzL2NvbnZleW9yX2Ryb3BwZXIuZ2xiJywgKGdsdGYpID0+IHtcbiAgICAgIHRoaXMuY29udmV5b3JUZW1wbGF0ZSA9IGdsdGYuc2NlbmU7XG4gICAgICAvLyBJbnN0YW50aWF0ZSBhbnkgYmF5cyBhbHJlYWR5IHVwZ3JhZGVkIGZyb20gc2F2ZWQgc3RhdGVcbiAgICAgIGZvciAoY29uc3QgYmF5IG9mIHRoaXMuYXV0b21hdGlvbkJheXMpIHtcbiAgICAgICAgaWYgKGJheS5sZXZlbCA+IDAgJiYgIWJheS5tYWNoaW5lR3JvdXApIHtcbiAgICAgICAgICB0aGlzLnNwYXduQ29udmV5b3JWaXN1YWwoYmF5KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN5bmNBdXRvbWF0aW9uVmlzdWFsKGJheUluZGV4OiBudW1iZXIsIGxldmVsOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBiYXkgPSB0aGlzLmF1dG9tYXRpb25CYXlzW2JheUluZGV4XTtcbiAgICBpZiAoIWJheSkgcmV0dXJuO1xuICAgIGJheS5sZXZlbCA9IGxldmVsO1xuICAgIGlmIChsZXZlbCA+IDAgJiYgIWJheS5tYWNoaW5lR3JvdXAgJiYgdGhpcy5jb252ZXlvclRlbXBsYXRlKSB7XG4gICAgICB0aGlzLnNwYXduQ29udmV5b3JWaXN1YWwoYmF5KTtcbiAgICB9XG4gICAgaWYgKGJheS5tYWNoaW5lR3JvdXApIHtcbiAgICAgIGNvbnN0IHMgPSAxLjAgKyAobGV2ZWwgLSAxKSAqIDAuMDY7XG4gICAgICBiYXkubWFjaGluZUdyb3VwLnNjYWxlLnNldChzLCBzLCBzKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ29udmV5b3JWaXN1YWwoYmF5OiBBdXRvbWF0aW9uQmF5KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmNvbnZleW9yVGVtcGxhdGUpIHJldHVybjtcbiAgICBjb25zdCBjbG9uZSA9IHRoaXMuY29udmV5b3JUZW1wbGF0ZS5jbG9uZSh0cnVlKTtcbiAgICBjbG9uZS5wb3NpdGlvbi5jb3B5KGJheS5wYWRQb3MpO1xuICAgIC8vIENvbnZleW9yIGNodXRlIHBvaW50cyBhbG9uZyAtWiBpbiBleHBvcnRlZCBHTEIsIHNvIGxvb2tBdCgwLCAwLCAwKSBwb2ludHMgaXQgc3RyYWlnaHQgaW50byB0aGUgcGl0IVxuICAgIGNsb25lLmxvb2tBdCgwLCAwLCAwKTtcblxuICAgIGNvbnN0IHNsYXRzOiBUSFJFRS5PYmplY3QzRFtdID0gW107XG4gICAgbGV0IGJlYWNvbk1hdDogVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwgfCBudWxsID0gbnVsbDtcbiAgICBjb25zdCBhY2NlbnQgPSBBVVRPTUFUSU9OU1tiYXkuaW5kZXhdPy5hY2NlbnRDb2xvciA/PyAweGY1YTYyMztcblxuICAgIGNsb25lLnRyYXZlcnNlKChjaGlsZCkgPT4ge1xuICAgICAgaWYgKGNoaWxkIGluc3RhbmNlb2YgVEhSRUUuTWVzaCkge1xuICAgICAgICBjaGlsZC5jYXN0U2hhZG93ID0gdHJ1ZTtcbiAgICAgICAgY2hpbGQucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICAgIGlmIChjaGlsZC5uYW1lLnN0YXJ0c1dpdGgoJ1NsYXRfJykpIHtcbiAgICAgICAgICBzbGF0cy5wdXNoKGNoaWxkKTtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBvcmlnTWF0ID0gY2hpbGQubWF0ZXJpYWwgYXMgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWw7XG4gICAgICAgIGlmIChvcmlnTWF0ICYmIG9yaWdNYXQubmFtZSA9PT0gJ0hvcHBlck9yYW5nZScpIHtcbiAgICAgICAgICBjb25zdCB0aW50ZWQgPSBvcmlnTWF0LmNsb25lKCk7XG4gICAgICAgICAgdGludGVkLmNvbG9yLnNldEhleChhY2NlbnQpO1xuICAgICAgICAgIGNoaWxkLm1hdGVyaWFsID0gdGludGVkO1xuICAgICAgICB9XG4gICAgICAgIGlmIChvcmlnTWF0ICYmIG9yaWdNYXQubmFtZSA9PT0gJ0JlYWNvbkFtYmVyJykge1xuICAgICAgICAgIGJlYWNvbk1hdCA9IG9yaWdNYXQuY2xvbmUoKTtcbiAgICAgICAgICBjaGlsZC5tYXRlcmlhbCA9IGJlYWNvbk1hdDtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgYmF5Lm1hY2hpbmVHcm91cCA9IGNsb25lO1xuICAgIGJheS5zbGF0cyA9IHNsYXRzO1xuICAgIGJheS5iZWFjb25NYXQgPSBiZWFjb25NYXQ7XG4gICAgdGhpcy5zY2VuZS5hZGQoY2xvbmUpO1xuICB9XG5cbiAgcHJpdmF0ZSBpbml0SXRlbVBvb2woKTogdm9pZCB7XG4gICAgY29uc3QgcG9vbFNpemUgPSAxMTA7XG4gICAgY29uc3QgZGVmYXVsdE1hdCA9IG5ldyBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCh7IGNvbG9yOiAweDdiNTIzMCwgcm91Z2huZXNzOiAwLjg1IH0pO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcG9vbFNpemU7IGkrKykge1xuICAgICAgY29uc3QgbSA9IG5ldyBUSFJFRS5NZXNoKHRoaXMuc2hhcGVHZW9zLmNsb2QsIGRlZmF1bHRNYXQpO1xuICAgICAgbS52aXNpYmxlID0gZmFsc2U7XG4gICAgICBtLmNhc3RTaGFkb3cgPSBmYWxzZTtcbiAgICAgIG0ucmVjZWl2ZVNoYWRvdyA9IHRydWU7XG4gICAgICB0aGlzLnNjZW5lLmFkZChtKTtcbiAgICAgIHRoaXMuaXRlbVBvb2wucHVzaChtKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldE1hdGVyaWFsRm9yRGVmKGRlZjogTWF0ZXJpYWxEZWYpOiBUSFJFRS5NZXNoU3RhbmRhcmRNYXRlcmlhbCB7XG4gICAgbGV0IG1hdCA9IHRoaXMuc2hhcGVNYXRzLmdldChkZWYuaWQpO1xuICAgIGlmICghbWF0KSB7XG4gICAgICBtYXQgPSBuZXcgVEhSRUUuTWVzaFN0YW5kYXJkTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogZGVmLmNvbG9yLFxuICAgICAgICByb3VnaG5lc3M6IGRlZi5zaGFwZSA9PT0gJ2dpcmRlcicgPyAwLjQ1IDogZGVmLnNoYXBlID09PSAnb3JlJyA/IDAuMzIgOiAwLjg2LFxuICAgICAgICBtZXRhbG5lc3M6IGRlZi5zaGFwZSA9PT0gJ2dpcmRlcicgPyAwLjcyIDogZGVmLnNoYXBlID09PSAnb3JlJyA/IDAuMzUgOiAwLjA2LFxuICAgICAgICBlbWlzc2l2ZTogZGVmLnNoYXBlID09PSAnb3JlJyA/IG5ldyBUSFJFRS5Db2xvcigweDEzNmE3NSkgOiBuZXcgVEhSRUUuQ29sb3IoMHgwMDAwMDApLFxuICAgICAgICBlbWlzc2l2ZUludGVuc2l0eTogZGVmLnNoYXBlID09PSAnb3JlJyA/IDAuOCA6IDAsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuc2hhcGVNYXRzLnNldChkZWYuaWQsIG1hdCk7XG4gICAgfVxuICAgIHJldHVybiBtYXQ7XG4gIH1cblxuICBwdWJsaWMgYWNxdWlyZUl0ZW1NZXNoKGRlZjogTWF0ZXJpYWxEZWYpOiBudW1iZXIge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5pdGVtUG9vbC5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgbSA9IHRoaXMuaXRlbVBvb2xbaV07XG4gICAgICBpZiAoIW0udmlzaWJsZSkge1xuICAgICAgICBtLmdlb21ldHJ5ID0gdGhpcy5zaGFwZUdlb3NbZGVmLnNoYXBlXTtcbiAgICAgICAgbS5tYXRlcmlhbCA9IHRoaXMuZ2V0TWF0ZXJpYWxGb3JEZWYoZGVmKTtcbiAgICAgICAgbS5zY2FsZS5zZXRTY2FsYXIoZGVmLnNjYWxlKTtcbiAgICAgICAgbS52aXNpYmxlID0gdHJ1ZTtcbiAgICAgICAgcmV0dXJuIGk7XG4gICAgICB9XG4gICAgfVxuICAgIHJldHVybiAtMTtcbiAgfVxuXG4gIHB1YmxpYyByZWxlYXNlSXRlbU1lc2goaWR4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoaWR4ID49IDAgJiYgaWR4IDwgdGhpcy5pdGVtUG9vbC5sZW5ndGgpIHtcbiAgICAgIHRoaXMuaXRlbVBvb2xbaWR4XS52aXNpYmxlID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN5bmNGYWxsaW5nSXRlbXMoaXRlbXM6IEZhbGxpbmdJdGVtW10pOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGl0IG9mIGl0ZW1zKSB7XG4gICAgICBpZiAoaXQubWVzaEluZGV4IDwgMCkgY29udGludWU7XG4gICAgICBjb25zdCBtID0gdGhpcy5pdGVtUG9vbFtpdC5tZXNoSW5kZXhdO1xuICAgICAgbS5wb3NpdGlvbi5zZXQoaXQueCwgaXQueSwgaXQueik7XG4gICAgICBtLnJvdGF0aW9uLnNldChpdC5yeCwgaXQucnksIGl0LnJ6KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGluaXREdXN0UG9vbCgpOiB2b2lkIHtcbiAgICBjb25zdCBnZW8gPSBuZXcgVEhSRUUuRG9kZWNhaGVkcm9uR2VvbWV0cnkoMC40NSwgMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0MjsgaSsrKSB7XG4gICAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuTWVzaEJhc2ljTWF0ZXJpYWwoe1xuICAgICAgICBjb2xvcjogMHhkOWMyYTMsXG4gICAgICAgIHRyYW5zcGFyZW50OiB0cnVlLFxuICAgICAgICBvcGFjaXR5OiAwLjc1LFxuICAgICAgICBkZXB0aFdyaXRlOiBmYWxzZSxcbiAgICAgIH0pO1xuICAgICAgY29uc3QgbWVzaCA9IG5ldyBUSFJFRS5NZXNoKGdlbywgbWF0KTtcbiAgICAgIG1lc2gudmlzaWJsZSA9IGZhbHNlO1xuICAgICAgdGhpcy5zY2VuZS5hZGQobWVzaCk7XG4gICAgICB0aGlzLmR1c3RQdWZmcy5wdXNoKHsgbWVzaCwgdng6IDAsIHZ5OiAwLCB2ejogMCwgbGlmZTogMCwgbWF4TGlmZTogMC42LCBhY3RpdmU6IGZhbHNlIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzcGF3bkltcGFjdEJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCB6OiBudW1iZXIsIGNvbG9ySGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBsZXQgc3Bhd25lZCA9IDA7XG4gICAgZm9yIChjb25zdCBwdWZmIG9mIHRoaXMuZHVzdFB1ZmZzKSB7XG4gICAgICBpZiAocHVmZi5hY3RpdmUpIGNvbnRpbnVlO1xuICAgICAgcHVmZi5hY3RpdmUgPSB0cnVlO1xuICAgICAgcHVmZi5saWZlID0gMDtcbiAgICAgIHB1ZmYubWF4TGlmZSA9IDAuNDIgKyBNYXRoLnJhbmRvbSgpICogMC4yNTtcbiAgICAgIHB1ZmYubWVzaC52aXNpYmxlID0gdHJ1ZTtcbiAgICAgIHB1ZmYubWVzaC5wb3NpdGlvbi5zZXQoeCwgeSArIDAuMiwgeik7XG4gICAgICBwdWZmLm1lc2guc2NhbGUuc2V0U2NhbGFyKDAuNTUgKyBNYXRoLnJhbmRvbSgpICogMC40KTtcbiAgICAgIGNvbnN0IG1hdCA9IHB1ZmYubWVzaC5tYXRlcmlhbCBhcyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbDtcbiAgICAgIG1hdC5jb2xvci5zZXRIZXgoY29sb3JIZXgpLmxlcnAobmV3IFRIUkVFLkNvbG9yKDB4ZTZkNmJlKSwgMC41KTtcbiAgICAgIG1hdC5vcGFjaXR5ID0gMC44O1xuICAgICAgY29uc3QgYW5nID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BkID0gMS42ICsgTWF0aC5yYW5kb20oKSAqIDIuODtcbiAgICAgIHB1ZmYudnggPSBNYXRoLmNvcyhhbmcpICogc3BkO1xuICAgICAgcHVmZi52eSA9IDIuMCArIE1hdGgucmFuZG9tKCkgKiAyLjU7XG4gICAgICBwdWZmLnZ6ID0gTWF0aC5zaW4oYW5nKSAqIHNwZDtcbiAgICAgIHNwYXduZWQrKztcbiAgICAgIGlmIChzcGF3bmVkID49IDMpIGJyZWFrO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaW5pdFJhaW5TeXN0ZW0oKTogdm9pZCB7XG4gICAgdGhpcy5yYWluUG9zaXRpb25zID0gbmV3IEZsb2F0MzJBcnJheSh0aGlzLnJhaW5Db3VudCAqIDYpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5yYWluQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgeCA9IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDYyO1xuICAgICAgY29uc3QgeSA9IE1hdGgucmFuZG9tKCkgKiAzNCAtIDg7XG4gICAgICBjb25zdCB6ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNjI7XG4gICAgICBjb25zdCBpZHggPSBpICogNjtcbiAgICAgIHRoaXMucmFpblBvc2l0aW9uc1tpZHhdID0geDtcbiAgICAgIHRoaXMucmFpblBvc2l0aW9uc1tpZHggKyAxXSA9IHk7XG4gICAgICB0aGlzLnJhaW5Qb3NpdGlvbnNbaWR4ICsgMl0gPSB6O1xuICAgICAgdGhpcy5yYWluUG9zaXRpb25zW2lkeCArIDNdID0geCAtIDAuMTQ7XG4gICAgICB0aGlzLnJhaW5Qb3NpdGlvbnNbaWR4ICsgNF0gPSB5IC0gMS4xNTtcbiAgICAgIHRoaXMucmFpblBvc2l0aW9uc1tpZHggKyA1XSA9IHo7XG4gICAgfVxuICAgIGNvbnN0IGdlbyA9IG5ldyBUSFJFRS5CdWZmZXJHZW9tZXRyeSgpO1xuICAgIGdlby5zZXRBdHRyaWJ1dGUoJ3Bvc2l0aW9uJywgbmV3IFRIUkVFLkJ1ZmZlckF0dHJpYnV0ZSh0aGlzLnJhaW5Qb3NpdGlvbnMsIDMpKTtcbiAgICBjb25zdCBtYXQgPSBuZXcgVEhSRUUuTGluZUJhc2ljTWF0ZXJpYWwoe1xuICAgICAgY29sb3I6IDB4YjlkY2ZmLFxuICAgICAgdHJhbnNwYXJlbnQ6IHRydWUsXG4gICAgICBvcGFjaXR5OiAwLjAsXG4gICAgfSk7XG4gICAgdGhpcy5yYWluTGluZXMgPSBuZXcgVEhSRUUuTGluZVNlZ21lbnRzKGdlbywgbWF0KTtcbiAgICB0aGlzLnJhaW5MaW5lcy5mcnVzdHVtQ3VsbGVkID0gZmFsc2U7XG4gICAgdGhpcy5zY2VuZS5hZGQodGhpcy5yYWluTGluZXMpO1xuICB9XG5cbiAgcHVibGljIHB1bHNlUmVnaXN0ZXIoKTogdm9pZCB7XG4gICAgdGhpcy5yZWdpc3RlclB1bHNlID0gMS4wO1xuICB9XG5cbiAgcHVibGljIGdldEZpbGxTdXJmYWNlWShmaWxsUmF0aW86IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEsIGZpbGxSYXRpbykpO1xuICAgIHJldHVybiBQSVRfQk9UVE9NX1kgKyBjbGFtcGVkICogKFBJVF9UT1BfRklMTF9ZIC0gUElUX0JPVFRPTV9ZKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoZHQ6IG51bWJlciwgZWxhcHNlZDogbnVtYmVyLCBmaWxsUmF0aW86IG51bWJlciwgaXNSYWluaW5nOiBib29sZWFuKTogdm9pZCB7XG4gICAgLy8gVXBkYXRlIHJpc2luZyBwaXQgZmlsbCBtb3VuZCBoZWlnaHRcbiAgICBjb25zdCB0YXJnZXRTdXJmYWNlWSA9IHRoaXMuZ2V0RmlsbFN1cmZhY2VZKGZpbGxSYXRpbyk7XG4gICAgY29uc3QgdGFyZ2V0TW91bmRZID0gdGFyZ2V0U3VyZmFjZVkgLSAxLjQ7XG4gICAgdGhpcy5maWxsTW91bmQucG9zaXRpb24ueSArPSAodGFyZ2V0TW91bmRZIC0gdGhpcy5maWxsTW91bmQucG9zaXRpb24ueSkgKiBNYXRoLm1pbigxLCBkdCAqIDYpO1xuXG4gICAgLy8gQW5pbWF0ZSBjYXNoIHJlZ2lzdGVyIExFRCBwdWxzZSBvbiBlYXJuaW5nc1xuICAgIGlmICh0aGlzLnJlZ2lzdGVyUHVsc2UgPiAwKSB7XG4gICAgICB0aGlzLnJlZ2lzdGVyUHVsc2UgPSBNYXRoLm1heCgwLCB0aGlzLnJlZ2lzdGVyUHVsc2UgLSBkdCAqIDMuNSk7XG4gICAgICBpZiAodGhpcy5yZWdpc3RlckxlZE1hdCkge1xuICAgICAgICB0aGlzLnJlZ2lzdGVyTGVkTWF0LmVtaXNzaXZlSW50ZW5zaXR5ID0gMi4wICsgdGhpcy5yZWdpc3RlclB1bHNlICogNC4wO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFuaW1hdGUgYWN0aXZlIGF1dG9tYXRlZCBjb252ZXlvcnMgKGJlbHQgc2xhdHMgKyBibGlua2luZyBhbWJlciBiZWFjb25zKVxuICAgIGNvbnN0IHNwZWVkRmFjdG9yID0gaXNSYWluaW5nID8gMC42OCA6IDEuMDtcbiAgICBmb3IgKGNvbnN0IGJheSBvZiB0aGlzLmF1dG9tYXRpb25CYXlzKSB7XG4gICAgICBpZiAoIWJheS5tYWNoaW5lR3JvdXAgfHwgYmF5LmxldmVsIDw9IDApIGNvbnRpbnVlO1xuICAgICAgaWYgKGJheS5iZWFjb25NYXQpIHtcbiAgICAgICAgYmF5LmJlYWNvbk1hdC5lbWlzc2l2ZUludGVuc2l0eSA9IDEuNCArIE1hdGguc2luKGVsYXBzZWQgKiA1ICsgYmF5LmluZGV4KSAqIDAuOTtcbiAgICAgIH1cbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgYmF5LnNsYXRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHNsYXQgPSBiYXkuc2xhdHNbaV07XG4gICAgICAgIC8vIFNjcm9sbCBzbGF0IHRvd2FyZCAtWiAob3ZlciBwaXQgZWRnZSkgYW5kIHdyYXBcbiAgICAgICAgc2xhdC5wb3NpdGlvbi56IC09IGR0ICogKDEuMiArIGJheS5sZXZlbCAqIDAuMjUpICogc3BlZWRGYWN0b3I7XG4gICAgICAgIGlmIChzbGF0LnBvc2l0aW9uLnogPCAtMS42KSB7XG4gICAgICAgICAgc2xhdC5wb3NpdGlvbi56ICs9IDMuMjtcbiAgICAgICAgfVxuICAgICAgICBzbGF0LnBvc2l0aW9uLnkgPSAxLjU2IC0gc2xhdC5wb3NpdGlvbi56ICogMC4wODtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgaW1wYWN0IGR1c3QgcHVmZnNcbiAgICBmb3IgKGNvbnN0IHB1ZmYgb2YgdGhpcy5kdXN0UHVmZnMpIHtcbiAgICAgIGlmICghcHVmZi5hY3RpdmUpIGNvbnRpbnVlO1xuICAgICAgcHVmZi5saWZlICs9IGR0O1xuICAgICAgaWYgKHB1ZmYubGlmZSA+PSBwdWZmLm1heExpZmUpIHtcbiAgICAgICAgcHVmZi5hY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgcHVmZi5tZXNoLnZpc2libGUgPSBmYWxzZTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwdWZmLm1lc2gucG9zaXRpb24ueCArPSBwdWZmLnZ4ICogZHQ7XG4gICAgICBwdWZmLm1lc2gucG9zaXRpb24ueSArPSBwdWZmLnZ5ICogZHQ7XG4gICAgICBwdWZmLm1lc2gucG9zaXRpb24ueiArPSBwdWZmLnZ6ICogZHQ7XG4gICAgICBwdWZmLnZ5IC09IDQuNSAqIGR0O1xuICAgICAgY29uc3QgdCA9IHB1ZmYubGlmZSAvIHB1ZmYubWF4TGlmZTtcbiAgICAgIHB1ZmYubWVzaC5zY2FsZS5zZXRTY2FsYXIoMC42ICsgdCAqIDEuMzUpO1xuICAgICAgKHB1ZmYubWVzaC5tYXRlcmlhbCBhcyBUSFJFRS5NZXNoQmFzaWNNYXRlcmlhbCkub3BhY2l0eSA9ICgxIC0gdCkgKiAwLjcyO1xuICAgIH1cblxuICAgIC8vIER5bmFtaWMgV2VhdGhlciBUcmFuc2l0aW9uIChDbGVhciA8LT4gSGVhdnkgUmFpbnN0b3JtKVxuICAgIGNvbnN0IHRhcmdldFJhaW4gPSBpc1JhaW5pbmcgPyAxIDogMDtcbiAgICB0aGlzLnJhaW5WaXN1YWxCbGVuZCArPSAodGFyZ2V0UmFpbiAtIHRoaXMucmFpblZpc3VhbEJsZW5kKSAqIE1hdGgubWluKDEsIGR0ICogMi4yKTtcblxuICAgIGNvbnN0IGJnID0gdGhpcy5zY2VuZS5iYWNrZ3JvdW5kIGFzIFRIUkVFLkNvbG9yO1xuICAgIGJnLmxlcnBDb2xvcnModGhpcy5jbGVhclNreUNvbG9yLCB0aGlzLnJhaW5Ta3lDb2xvciwgdGhpcy5yYWluVmlzdWFsQmxlbmQpO1xuICAgIGNvbnN0IGZvZyA9IHRoaXMuc2NlbmUuZm9nIGFzIFRIUkVFLkZvZ0V4cDI7XG4gICAgZm9nLmNvbG9yLmxlcnBDb2xvcnModGhpcy5jbGVhckZvZ0NvbG9yLCB0aGlzLnJhaW5Gb2dDb2xvciwgdGhpcy5yYWluVmlzdWFsQmxlbmQpO1xuICAgIGZvZy5kZW5zaXR5ID0gMC4wMTE1ICsgdGhpcy5yYWluVmlzdWFsQmxlbmQgKiAwLjAxMTtcblxuICAgIHRoaXMuc3VuTGlnaHQuaW50ZW5zaXR5ID0gMi44IC0gdGhpcy5yYWluVmlzdWFsQmxlbmQgKiAxLjQ1O1xuICAgIHRoaXMuaGVtaUxpZ2h0LmludGVuc2l0eSA9IDEuNTUgLSB0aGlzLnJhaW5WaXN1YWxCbGVuZCAqIDAuNDU7XG5cbiAgICAvLyBTbGljayB3ZXQgc3VyZmFjZXMgZHVyaW5nIHJhaW4hXG4gICAgdGhpcy5ncm91bmRNYXQucm91Z2huZXNzID0gMC44OCAtIHRoaXMucmFpblZpc3VhbEJsZW5kICogMC41NjtcbiAgICB0aGlzLnBpdFdhbGxNYXQucm91Z2huZXNzID0gMC45MCAtIHRoaXMucmFpblZpc3VhbEJsZW5kICogMC40ODtcbiAgICB0aGlzLmZpbGxNb3VuZE1hdC5yb3VnaG5lc3MgPSAwLjkyIC0gdGhpcy5yYWluVmlzdWFsQmxlbmQgKiAwLjUwO1xuXG4gICAgLy8gUmFpbiBwYXJ0aWNsZSBzdHJlYWsgbW90aW9uXG4gICAgY29uc3QgcmFpbk1hdCA9IHRoaXMucmFpbkxpbmVzLm1hdGVyaWFsIGFzIFRIUkVFLkxpbmVCYXNpY01hdGVyaWFsO1xuICAgIHJhaW5NYXQub3BhY2l0eSA9IHRoaXMucmFpblZpc3VhbEJsZW5kICogMC41ODtcbiAgICB0aGlzLnJhaW5MaW5lcy52aXNpYmxlID0gdGhpcy5yYWluVmlzdWFsQmxlbmQgPiAwLjAyO1xuICAgIGlmICh0aGlzLnJhaW5MaW5lcy52aXNpYmxlKSB7XG4gICAgICBjb25zdCBwb3NBcnIgPSB0aGlzLnJhaW5Qb3NpdGlvbnM7XG4gICAgICBjb25zdCBmYWxsU3RlcCA9IDI4ICogZHQ7XG4gICAgICBjb25zdCB3aW5kU3RlcCA9IDMuMiAqIGR0O1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnJhaW5Db3VudDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGlkeCA9IGkgKiA2O1xuICAgICAgICBwb3NBcnJbaWR4XSAtPSB3aW5kU3RlcDtcbiAgICAgICAgcG9zQXJyW2lkeCArIDFdIC09IGZhbGxTdGVwO1xuICAgICAgICBwb3NBcnJbaWR4ICsgM10gLT0gd2luZFN0ZXA7XG4gICAgICAgIHBvc0FycltpZHggKyA0XSAtPSBmYWxsU3RlcDtcbiAgICAgICAgaWYgKHBvc0FycltpZHggKyAxXSA8IC0xMCkge1xuICAgICAgICAgIGNvbnN0IHJ4ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNjI7XG4gICAgICAgICAgY29uc3QgcnkgPSAyMiArIE1hdGgucmFuZG9tKCkgKiA2O1xuICAgICAgICAgIGNvbnN0IHJ6ID0gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNjI7XG4gICAgICAgICAgcG9zQXJyW2lkeF0gPSByeDtcbiAgICAgICAgICBwb3NBcnJbaWR4ICsgMV0gPSByeTtcbiAgICAgICAgICBwb3NBcnJbaWR4ICsgMl0gPSByejtcbiAgICAgICAgICBwb3NBcnJbaWR4ICsgM10gPSByeCAtIDAuMTQ7XG4gICAgICAgICAgcG9zQXJyW2lkeCArIDRdID0gcnkgLSAxLjE1O1xuICAgICAgICAgIHBvc0FycltpZHggKyA1XSA9IHJ6O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLnJhaW5MaW5lcy5nZW9tZXRyeS5hdHRyaWJ1dGVzLnBvc2l0aW9uLm5lZWRzVXBkYXRlID0gdHJ1ZTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgKiBhcyBUSFJFRSBmcm9tICd0aHJlZSc7XG5pbXBvcnQge1xuICBBVVRPTUFUSU9OUyxcbiAgREVGQVVMVF9TQVZFLFxuICBGYWxsaW5nSXRlbSxcbiAgR0VBUl9VUEdSQURFUyxcbiAgTUFURVJJQUxTLFxuICBNYXRlcmlhbERlZixcbiAgU2F2ZURhdGEsXG4gIFRPT0xfVVBHUkFERVMsXG4gIFRvb2xJZCxcbiAgV2VhdGhlcktpbmQsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgUElUX1JJTV9SQURJVVMsIFF1YXJyeVdvcmxkIH0gZnJvbSAnLi93b3JsZCc7XG5pbXBvcnQgeyBBdWRpb01hbmFnZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IHBlcnNpc3RTYXZlIH0gZnJvbSAnLi9wbGF0Zm9ybSc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2ltQ2FsbGJhY2tzIHtcbiAgb25DYXNoUG9wdXA6IChhbW91bnQ6IG51bWJlciwgZnJvbUF1dG86IGJvb2xlYW4pID0+IHZvaWQ7XG4gIG9uUGl0Q29tcGxldGVkOiAodGllcjogbnVtYmVyLCBib251c0Nhc2g6IG51bWJlcikgPT4gdm9pZDtcbiAgb25TdGF0ZUNoYW5nZWQ6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBUeWNvb25TaW11bGF0aW9uIHtcbiAgcHVibGljIHNhdmU6IFNhdmVEYXRhID0gc3RydWN0dXJlZENsb25lKERFRkFVTFRfU0FWRSk7XG4gIHB1YmxpYyB3ZWF0aGVyOiBXZWF0aGVyS2luZCA9ICdjbGVhcic7XG4gIHB1YmxpYyB3ZWF0aGVyVGltZXIgPSA0ODsgLy8gRmlyc3QgcmFpbnN0b3JtIGFycml2ZXMgfjQ4cyBpbnRvIHNoaWZ0XG4gIHB1YmxpYyB0b29sQ29vbGRvd24gPSAwO1xuICBwdWJsaWMgcGl0Q29tcGxldGVkUGVuZGluZyA9IGZhbHNlO1xuICBwdWJsaWMgcmVhZG9ubHkgZmFsbGluZ0l0ZW1zOiBGYWxsaW5nSXRlbVtdID0gW107XG5cbiAgcHJpdmF0ZSBuZXh0SXRlbUlkID0gMTtcbiAgcHJpdmF0ZSByZWFkb25seSBhdXRvQWNjdW11bGF0b3JzID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcbiAgcHJpdmF0ZSByZWFkb25seSB3b3JsZDogUXVhcnJ5V29ybGQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSByZWFkb25seSBjYWxsYmFja3M6IFNpbUNhbGxiYWNrcztcblxuICBjb25zdHJ1Y3Rvcih3b3JsZDogUXVhcnJ5V29ybGQsIGF1ZGlvOiBBdWRpb01hbmFnZXIsIGNhbGxiYWNrczogU2ltQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy53b3JsZCA9IHdvcmxkO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgfVxuXG4gIHB1YmxpYyBhcHBseUxvYWRlZFNhdmUobG9hZGVkOiBTYXZlRGF0YSk6IHZvaWQge1xuICAgIHRoaXMuc2F2ZSA9IGxvYWRlZDtcbiAgICBmb3IgKGNvbnN0IGF1dG8gb2YgQVVUT01BVElPTlMpIHtcbiAgICAgIGNvbnN0IGx2bCA9IHRoaXMuc2F2ZS5hdXRvbWF0aW9uTGV2ZWxzW2F1dG8uaWRdID8/IDA7XG4gICAgICBpZiAobHZsID4gMCkge1xuICAgICAgICB0aGlzLndvcmxkLnN5bmNBdXRvbWF0aW9uVmlzdWFsKGF1dG8uYmF5SW5kZXgsIGx2bCk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhdGVDaGFuZ2VkKCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0UmFpblNsb3dkb3duRmFjdG9yKCk6IG51bWJlciB7XG4gICAgaWYgKHRoaXMud2VhdGhlciAhPT0gJ3JhaW4nKSByZXR1cm4gMS4wO1xuICAgIC8vIEJhc2UgaGVhdnkgcmFpbiBzbG93cyBkcm9wcGluZyBieSAzNSU7IGVhY2ggUmFpbiBHZWFyIGxldmVsIHJlY292ZXJzIDclXG4gICAgY29uc3QgcmFpbkdlYXIgPSB0aGlzLnNhdmUuZ2VhckxldmVscy5yYWluR2VhciA/PyAwO1xuICAgIGNvbnN0IHBlbmFsdHkgPSBNYXRoLm1heCgwLjA3LCAwLjM1IC0gcmFpbkdlYXIgKiAwLjA3KTtcbiAgICByZXR1cm4gMS4wIC0gcGVuYWx0eTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRSYWluU2xvd2Rvd25QY3QoKTogbnVtYmVyIHtcbiAgICByZXR1cm4gTWF0aC5yb3VuZCgoMSAtIHRoaXMuZ2V0UmFpblNsb3dkb3duRmFjdG9yKCkpICogMTAwKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRWYWx1ZU11bHRpcGxpZXIoKTogbnVtYmVyIHtcbiAgICBjb25zdCBib29zdEx2bCA9IHRoaXMuc2F2ZS5nZWFyTGV2ZWxzLnZhbHVlQm9vc3QgPz8gMDtcbiAgICBjb25zdCB0aWVyTXVsdCA9IDEgKyAodGhpcy5zYXZlLnBpdFRpZXIgLSAxKSAqIDAuNDU7XG4gICAgcmV0dXJuICgxICsgYm9vc3RMdmwgKiAwLjI1KSAqIHRpZXJNdWx0O1xuICB9XG5cbiAgcHVibGljIGdldFVubG9ja2VkTWF0ZXJpYWxQb29sKCk6IE1hdGVyaWFsRGVmW10ge1xuICAgIGNvbnN0IGxpc3QgPSBNQVRFUklBTFMuZmlsdGVyKChtKSA9PiB0aGlzLnNhdmUudW5sb2NrZWRNYXRlcmlhbHMuaW5jbHVkZXMobS5pZCkpO1xuICAgIHJldHVybiBsaXN0Lmxlbmd0aCA+IDAgPyBsaXN0IDogW01BVEVSSUFMU1swXV07XG4gIH1cblxuICBwdWJsaWMgcGlja1JhbmRvbU1hdGVyaWFsKHByZWZlckhlYXZ5ID0gZmFsc2UpOiBNYXRlcmlhbERlZiB7XG4gICAgY29uc3QgcG9vbCA9IHRoaXMuZ2V0VW5sb2NrZWRNYXRlcmlhbFBvb2woKTtcbiAgICBpZiAocG9vbC5sZW5ndGggPT09IDEpIHJldHVybiBwb29sWzBdO1xuICAgIC8vIEJpYXMgdG93YXJkIG5ld2VyIHVubG9ja2VkIG1hdGVyaWFscyBzbyBidXlpbmcgYmV0dGVyIHNvaWwvcm9jayBpbW1lZGlhdGVseSBmZWVscyBncmVhdFxuICAgIGNvbnN0IHIgPSBNYXRoLnJhbmRvbSgpO1xuICAgIGlmIChwcmVmZXJIZWF2eSAmJiByIDwgMC43Mikge1xuICAgICAgcmV0dXJuIHBvb2xbcG9vbC5sZW5ndGggLSAxXTtcbiAgICB9XG4gICAgaWYgKHIgPCAwLjUyKSByZXR1cm4gcG9vbFtwb29sLmxlbmd0aCAtIDFdO1xuICAgIGlmIChyIDwgMC44MiAmJiBwb29sLmxlbmd0aCA+PSAyKSByZXR1cm4gcG9vbFtwb29sLmxlbmd0aCAtIDJdO1xuICAgIHJldHVybiBwb29sW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHBvb2wubGVuZ3RoKV07XG4gIH1cblxuICBwdWJsaWMgZ2V0QXV0b21hdGlvbkNvc3QoaWQ6IHN0cmluZyk6IG51bWJlciB7XG4gICAgY29uc3QgZGVmID0gQVVUT01BVElPTlMuZmluZCgoYSkgPT4gYS5pZCA9PT0gaWQpO1xuICAgIGlmICghZGVmKSByZXR1cm4gOTk5OTk5O1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuc2F2ZS5hdXRvbWF0aW9uTGV2ZWxzW2lkXSA/PyAwO1xuICAgIHJldHVybiBNYXRoLnJvdW5kKGRlZi5iYXNlQ29zdCAqIE1hdGgucG93KGRlZi5jb3N0U2NhbGUsIGx2bCkpO1xuICB9XG5cbiAgcHVibGljIGdldFRvb2xDb3N0KGlkOiBUb29sSWQpOiBudW1iZXIge1xuICAgIGNvbnN0IGRlZiA9IFRPT0xfVVBHUkFERVMuZmluZCgodCkgPT4gdC5pZCA9PT0gaWQpO1xuICAgIGlmICghZGVmKSByZXR1cm4gOTk5OTk5O1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuc2F2ZS50b29sTGV2ZWxzW2lkXSA/PyAxO1xuICAgIHJldHVybiBNYXRoLnJvdW5kKGRlZi5iYXNlQ29zdCAqIE1hdGgucG93KGRlZi5jb3N0U2NhbGUsIGx2bCAtIDEpKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRHZWFyQ29zdChpZDogJ3JhaW5HZWFyJyB8ICd2YWx1ZUJvb3N0Jyk6IG51bWJlciB7XG4gICAgY29uc3QgZGVmID0gR0VBUl9VUEdSQURFUy5maW5kKChnKSA9PiBnLmlkID09PSBpZCk7XG4gICAgaWYgKCFkZWYpIHJldHVybiA5OTk5OTk7XG4gICAgY29uc3QgbHZsID0gdGhpcy5zYXZlLmdlYXJMZXZlbHNbaWRdID8/IDA7XG4gICAgcmV0dXJuIE1hdGgucm91bmQoZGVmLmJhc2VDb3N0ICogTWF0aC5wb3coZGVmLmNvc3RTY2FsZSwgbHZsKSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0QXV0b0Nhc2hQZXJTZWMoKTogbnVtYmVyIHtcbiAgICBjb25zdCBwb29sID0gdGhpcy5nZXRVbmxvY2tlZE1hdGVyaWFsUG9vbCgpO1xuICAgIGNvbnN0IGF2Z0Jhc2UgPSBwb29sLmxlbmd0aCA9PT0gMVxuICAgICAgPyBwb29sWzBdLmNhc2hWYWx1ZVxuICAgICAgOiBwb29sW3Bvb2wubGVuZ3RoIC0gMV0uY2FzaFZhbHVlICogMC42NSArIHBvb2xbTWF0aC5tYXgoMCwgcG9vbC5sZW5ndGggLSAyKV0uY2FzaFZhbHVlICogMC4zNTtcbiAgICBjb25zdCByYWluRmFjdG9yID0gdGhpcy5nZXRSYWluU2xvd2Rvd25GYWN0b3IoKTtcbiAgICBjb25zdCB2YWxNdWx0ID0gdGhpcy5nZXRWYWx1ZU11bHRpcGxpZXIoKTtcbiAgICBsZXQgdG90YWwgPSAwO1xuICAgIGZvciAoY29uc3QgZGVmIG9mIEFVVE9NQVRJT05TKSB7XG4gICAgICBjb25zdCBsdmwgPSB0aGlzLnNhdmUuYXV0b21hdGlvbkxldmVsc1tkZWYuaWRdID8/IDA7XG4gICAgICBpZiAobHZsIDw9IDApIGNvbnRpbnVlO1xuICAgICAgY29uc3QgcmF0ZSA9IGRlZi5iYXNlRHJvcHNQZXJTZWMgKiAoMSArIChsdmwgLSAxKSAqIDAuNDIpICogcmFpbkZhY3RvcjtcbiAgICAgIHRvdGFsICs9IHJhdGUgKiBhdmdCYXNlICogZGVmLnZhbHVlTXVsdGlwbGllciAqIHZhbE11bHQ7XG4gICAgfVxuICAgIHJldHVybiB0b3RhbDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRGaWxsUGVyY2VudCgpOiBudW1iZXIge1xuICAgIHJldHVybiBNYXRoLm1pbigxMDAsICh0aGlzLnNhdmUucGl0RmlsbCAvIE1hdGgubWF4KDEsIHRoaXMuc2F2ZS5waXRDYXBhY2l0eSkpICogMTAwKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyTWFudWFsRHJvcChcbiAgICBvcmlnaW46IFRIUkVFLlZlY3RvcjMsXG4gICAgYWltRGlyOiBUSFJFRS5WZWN0b3IzXG4gICk6IHsgZmlyZWQ6IGJvb2xlYW47IGNvb2xkb3duOiBudW1iZXIgfSB7XG4gICAgaWYgKHRoaXMudG9vbENvb2xkb3duID4gMCB8fCB0aGlzLnBpdENvbXBsZXRlZFBlbmRpbmcpIHtcbiAgICAgIHJldHVybiB7IGZpcmVkOiBmYWxzZSwgY29vbGRvd246IHRoaXMudG9vbENvb2xkb3duIH07XG4gICAgfVxuXG4gICAgY29uc3QgdG9vbElkID0gdGhpcy5zYXZlLmFjdGl2ZVRvb2w7XG4gICAgY29uc3QgZGVmID0gVE9PTF9VUEdSQURFUy5maW5kKCh0KSA9PiB0LmlkID09PSB0b29sSWQpID8/IFRPT0xfVVBHUkFERVNbMF07XG4gICAgY29uc3QgbHZsID0gdGhpcy5zYXZlLnRvb2xMZXZlbHNbdG9vbElkXSA/PyAxO1xuXG4gICAgY29uc3QgcmFpbkZhY3RvciA9IHRoaXMuZ2V0UmFpblNsb3dkb3duRmFjdG9yKCk7XG4gICAgLy8gU2xvd2VyIGRyb3BwaW5nIHNwZWVkIGR1cmluZyByYWluIG1lYW5zIGxvbmdlciBjb29sZG93biBiZXR3ZWVuIGRyb3BzXG4gICAgY29uc3Qgc3BlZWRVcGdyYWRlID0gMSArIChsdmwgLSAxKSAqIDAuMTQ7XG4gICAgY29uc3QgY29vbGRvd24gPSBkZWYuYmFzZUNvb2xkb3duIC8gKHNwZWVkVXBncmFkZSAqIHJhaW5GYWN0b3IpO1xuICAgIHRoaXMudG9vbENvb2xkb3duID0gY29vbGRvd247XG5cbiAgICBjb25zdCBjb3VudCA9IGRlZi5iYXNlQmF0Y2hDb3VudCArIChsdmwgLSAxKSAqICh0b29sSWQgPT09ICd3aGVlbGJhcnJvdycgPyAyIDogMSk7XG4gICAgY29uc3QgbGF1bmNoU3BlZWQgPSAoZGVmLmJhc2VTcGVlZCArIChsdmwgLSAxKSAqIDEuNCkgKiAoMC44NSArIDAuMTUgKiByYWluRmFjdG9yKTtcblxuICAgIC8vIENvbXB1dGUgYSBkaXJlY3Rpb24gdGhhdCBhaW1zIGdyYWNlZnVsbHkgaW50byB0aGUgcGl0IHdoZW4gbG9va2luZyByb3VnaGx5IHRvd2FyZCBjZW50ZXJcbiAgICBjb25zdCB0b1BpdCA9IG5ldyBUSFJFRS5WZWN0b3IzKC1vcmlnaW4ueCwgLTQuMCwgLW9yaWdpbi56KS5ub3JtYWxpemUoKTtcbiAgICBjb25zdCBkaXIgPSBhaW1EaXIuY2xvbmUoKS5ub3JtYWxpemUoKTtcbiAgICAvLyBJZiBwbGF5ZXIgaXMgYWltaW5nIHRvd2FyZCB0aGUgcGl0IGhlbWlzcGhlcmUsIGdlbnRseSBlbnN1cmUgYXJjIGNsZWFycyB0aGUgcmltXG4gICAgaWYgKGRpci5kb3QodG9QaXQpID4gMC4yNSkge1xuICAgICAgZGlyLnkgPSBNYXRoLm1heChkaXIueSwgdG9vbElkID09PSAnbGF1bmNoZXInID8gMC4xMiA6IDAuMDQpO1xuICAgICAgZGlyLm5vcm1hbGl6ZSgpO1xuICAgIH1cblxuICAgIGNvbnN0IHNwcmVhZCA9IHRvb2xJZCA9PT0gJ3doZWVsYmFycm93JyA/IDAuMjYgOiB0b29sSWQgPT09ICdzaG92ZWwnID8gMC4xNiA6IDAuMDU7XG4gICAgY29uc3QgdG9vbENhc2hCb251cyA9IHRvb2xJZCA9PT0gJ2xhdW5jaGVyJyA/IDEuNDUgOiB0b29sSWQgPT09ICd3aGVlbGJhcnJvdycgPyAxLjE1IDogMS4wO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBtYXQgPSB0aGlzLnBpY2tSYW5kb21NYXRlcmlhbCh0b29sSWQgPT09ICdsYXVuY2hlcicpO1xuICAgICAgY29uc3Qgc3ggPSBvcmlnaW4ueCArIGRpci54ICogMS4xNSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDU7XG4gICAgICBjb25zdCBzeSA9IG9yaWdpbi55IC0gMC4yOCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMjtcbiAgICAgIGNvbnN0IHN6ID0gb3JpZ2luLnogKyBkaXIueiAqIDEuMTUgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjQ1O1xuXG4gICAgICBjb25zdCB2eCA9IChkaXIueCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIHNwcmVhZCkgKiBsYXVuY2hTcGVlZDtcbiAgICAgIGNvbnN0IHZ5ID0gKGRpci55ICsgMC4xOCArIE1hdGgucmFuZG9tKCkgKiAwLjE0KSAqIGxhdW5jaFNwZWVkO1xuICAgICAgY29uc3QgdnogPSAoZGlyLnogKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiBzcHJlYWQpICogbGF1bmNoU3BlZWQ7XG5cbiAgICAgIHRoaXMuc3Bhd25GYWxsaW5nSXRlbShzeCwgc3ksIHN6LCB2eCwgdnksIHZ6LCBtYXQsIHRvb2xDYXNoQm9udXMsIGZhbHNlKTtcbiAgICB9XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXkodG9vbElkLCAwLjEpO1xuICAgIHJldHVybiB7IGZpcmVkOiB0cnVlLCBjb29sZG93biB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZhbGxpbmdJdGVtKFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgejogbnVtYmVyLFxuICAgIHZ4OiBudW1iZXIsXG4gICAgdnk6IG51bWJlcixcbiAgICB2ejogbnVtYmVyLFxuICAgIG1hdGVyaWFsOiBNYXRlcmlhbERlZixcbiAgICBjYXNoTXVsdGlwbGllcjogbnVtYmVyLFxuICAgIGZyb21BdXRvOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIC8vIENhcCBhY3RpdmUgYWlyYm9ybmUgaXRlbXMgZm9yIHNpbGt5IHBlcmZvcm1hbmNlXG4gICAgaWYgKHRoaXMuZmFsbGluZ0l0ZW1zLmxlbmd0aCA+PSAxMDApIHtcbiAgICAgIGNvbnN0IG9sZGVzdCA9IHRoaXMuZmFsbGluZ0l0ZW1zLnNoaWZ0KCk7XG4gICAgICBpZiAob2xkZXN0KSB7XG4gICAgICAgIHRoaXMud29ybGQucmVsZWFzZUl0ZW1NZXNoKG9sZGVzdC5tZXNoSW5kZXgpO1xuICAgICAgICB0aGlzLmNyZWRpdEl0ZW1JbXBhY3Qob2xkZXN0LCBmYWxzZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgbWVzaEluZGV4ID0gdGhpcy53b3JsZC5hY3F1aXJlSXRlbU1lc2gobWF0ZXJpYWwpO1xuICAgIHRoaXMuZmFsbGluZ0l0ZW1zLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dEl0ZW1JZCsrLFxuICAgICAgeCxcbiAgICAgIHksXG4gICAgICB6LFxuICAgICAgdngsXG4gICAgICB2eSxcbiAgICAgIHZ6LFxuICAgICAgcng6IE1hdGgucmFuZG9tKCkgKiA2LFxuICAgICAgcnk6IE1hdGgucmFuZG9tKCkgKiA2LFxuICAgICAgcno6IE1hdGgucmFuZG9tKCkgKiA2LFxuICAgICAgdnJ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA3LFxuICAgICAgdnJ5OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA3LFxuICAgICAgdnJ6OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA3LFxuICAgICAgbWF0ZXJpYWwsXG4gICAgICBjYXNoTXVsdGlwbGllcixcbiAgICAgIGZyb21BdXRvLFxuICAgICAgbWVzaEluZGV4LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVkaXRJdGVtSW1wYWN0KGl0ZW06IEZhbGxpbmdJdGVtLCBwbGF5Rng6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB2YWwgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKGl0ZW0ubWF0ZXJpYWwuY2FzaFZhbHVlICogaXRlbS5jYXNoTXVsdGlwbGllciAqIHRoaXMuZ2V0VmFsdWVNdWx0aXBsaWVyKCkpKTtcbiAgICB0aGlzLnNhdmUuY2FzaCArPSB2YWw7XG4gICAgdGhpcy5zYXZlLnRvdGFsRWFybmVkICs9IHZhbDtcbiAgICB0aGlzLnNhdmUuaXRlbXNEcm9wcGVkICs9IDE7XG4gICAgdGhpcy5zYXZlLnBpdEZpbGwgPSBNYXRoLm1pbih0aGlzLnNhdmUucGl0Q2FwYWNpdHksIHRoaXMuc2F2ZS5waXRGaWxsICsgaXRlbS5tYXRlcmlhbC5maWxsQW1vdW50KTtcblxuICAgIGlmIChwbGF5RngpIHtcbiAgICAgIGNvbnN0IHNmeEtleSA9XG4gICAgICAgIGl0ZW0ubWF0ZXJpYWwuc291bmRUeXBlID09PSAnbWV0YWwnXG4gICAgICAgICAgPyAnaW1wYWN0X21ldGFsJ1xuICAgICAgICAgIDogaXRlbS5tYXRlcmlhbC5zb3VuZFR5cGUgPT09ICdoZWF2eSdcbiAgICAgICAgICA/ICdpbXBhY3RfaGVhdnknXG4gICAgICAgICAgOiAnaW1wYWN0X3JvY2snO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KHNmeEtleSwgMC4xNCwgaXRlbS5mcm9tQXV0byA/IDAuNTUgOiAxLjApO1xuICAgICAgdGhpcy53b3JsZC5zcGF3bkltcGFjdEJ1cnN0KGl0ZW0ueCwgaXRlbS55LCBpdGVtLnosIGl0ZW0ubWF0ZXJpYWwuY29sb3IpO1xuICAgICAgdGhpcy53b3JsZC5wdWxzZVJlZ2lzdGVyKCk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkNhc2hQb3B1cCh2YWwsIGl0ZW0uZnJvbUF1dG8pO1xuICAgIH1cblxuICAgIGlmICghdGhpcy5waXRDb21wbGV0ZWRQZW5kaW5nICYmIHRoaXMuc2F2ZS5waXRGaWxsID49IHRoaXMuc2F2ZS5waXRDYXBhY2l0eSkge1xuICAgICAgdGhpcy5waXRDb21wbGV0ZWRQZW5kaW5nID0gdHJ1ZTtcbiAgICAgIGNvbnN0IGJvbnVzID0gTWF0aC5yb3VuZCgxODAgKiBNYXRoLnBvdygyLjEsIHRoaXMuc2F2ZS5waXRUaWVyIC0gMSkpO1xuICAgICAgdGhpcy5zYXZlLmNhc2ggKz0gYm9udXM7XG4gICAgICB0aGlzLnNhdmUudG90YWxFYXJuZWQgKz0gYm9udXM7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VwZ3JhZGUnLCAwLjAyKTtcbiAgICAgIHBlcnNpc3RTYXZlKHRoaXMuc2F2ZSk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblBpdENvbXBsZXRlZCh0aGlzLnNhdmUucGl0VGllciwgYm9udXMpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlVG9OZXh0UGl0VGllcigpOiB2b2lkIHtcbiAgICB0aGlzLnNhdmUucGl0VGllciArPSAxO1xuICAgIHRoaXMuc2F2ZS5waXRGaWxsID0gMDtcbiAgICB0aGlzLnNhdmUucGl0Q2FwYWNpdHkgPSBNYXRoLnJvdW5kKDI2MCAqIE1hdGgucG93KDIuMTUsIHRoaXMuc2F2ZS5waXRUaWVyIC0gMSkpO1xuICAgIHRoaXMucGl0Q29tcGxldGVkUGVuZGluZyA9IGZhbHNlO1xuICAgIHBlcnNpc3RTYXZlKHRoaXMuc2F2ZSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBidXlBdXRvbWF0aW9uKGlkOiBzdHJpbmcpOiBib29sZWFuIHtcbiAgICBjb25zdCBkZWYgPSBBVVRPTUFUSU9OUy5maW5kKChhKSA9PiBhLmlkID09PSBpZCk7XG4gICAgaWYgKCFkZWYpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBsdmwgPSB0aGlzLnNhdmUuYXV0b21hdGlvbkxldmVsc1tpZF0gPz8gMDtcbiAgICBpZiAobHZsID49IGRlZi5tYXhMZXZlbCkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGNvc3QgPSB0aGlzLmdldEF1dG9tYXRpb25Db3N0KGlkKTtcbiAgICBpZiAodGhpcy5zYXZlLmNhc2ggPCBjb3N0KSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLnNhdmUuY2FzaCAtPSBjb3N0O1xuICAgIHRoaXMuc2F2ZS5hdXRvbWF0aW9uTGV2ZWxzW2lkXSA9IGx2bCArIDE7XG4gICAgdGhpcy53b3JsZC5zeW5jQXV0b21hdGlvblZpc3VhbChkZWYuYmF5SW5kZXgsIGx2bCArIDEpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgndXBncmFkZScsIDAuMDUpO1xuICAgIHBlcnNpc3RTYXZlKHRoaXMuc2F2ZSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZWQoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBidXlNYXRlcmlhbChpZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgY29uc3QgZGVmID0gTUFURVJJQUxTLmZpbmQoKG0pID0+IG0uaWQgPT09IGlkKTtcbiAgICBpZiAoIWRlZikgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLnNhdmUudW5sb2NrZWRNYXRlcmlhbHMuaW5jbHVkZXMoaWQpKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMuc2F2ZS5jYXNoIDwgZGVmLmNvc3QpIHJldHVybiBmYWxzZTtcblxuICAgIHRoaXMuc2F2ZS5jYXNoIC09IGRlZi5jb3N0O1xuICAgIHRoaXMuc2F2ZS51bmxvY2tlZE1hdGVyaWFscy5wdXNoKGlkKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VwZ3JhZGUnLCAwLjA1KTtcbiAgICBwZXJzaXN0U2F2ZSh0aGlzLnNhdmUpO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhdGVDaGFuZ2VkKCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgYnV5VG9vbFVwZ3JhZGUoaWQ6IFRvb2xJZCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGRlZiA9IFRPT0xfVVBHUkFERVMuZmluZCgodCkgPT4gdC5pZCA9PT0gaWQpO1xuICAgIGlmICghZGVmKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgbHZsID0gdGhpcy5zYXZlLnRvb2xMZXZlbHNbaWRdID8/IDE7XG4gICAgaWYgKGx2bCA+PSBkZWYubWF4TGV2ZWwpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBjb3N0ID0gdGhpcy5nZXRUb29sQ29zdChpZCk7XG4gICAgaWYgKHRoaXMuc2F2ZS5jYXNoIDwgY29zdCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgdGhpcy5zYXZlLmNhc2ggLT0gY29zdDtcbiAgICB0aGlzLnNhdmUudG9vbExldmVsc1tpZF0gPSBsdmwgKyAxO1xuICAgIHRoaXMuYXVkaW8ucGxheSgndXBncmFkZScsIDAuMDUpO1xuICAgIHBlcnNpc3RTYXZlKHRoaXMuc2F2ZSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZWQoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyBidXlHZWFyVXBncmFkZShpZDogJ3JhaW5HZWFyJyB8ICd2YWx1ZUJvb3N0Jyk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IGRlZiA9IEdFQVJfVVBHUkFERVMuZmluZCgoZykgPT4gZy5pZCA9PT0gaWQpO1xuICAgIGlmICghZGVmKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgbHZsID0gdGhpcy5zYXZlLmdlYXJMZXZlbHNbaWRdID8/IDA7XG4gICAgaWYgKGx2bCA+PSBkZWYubWF4TGV2ZWwpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBjb3N0ID0gdGhpcy5nZXRHZWFyQ29zdChpZCk7XG4gICAgaWYgKHRoaXMuc2F2ZS5jYXNoIDwgY29zdCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgdGhpcy5zYXZlLmNhc2ggLT0gY29zdDtcbiAgICB0aGlzLnNhdmUuZ2VhckxldmVsc1tpZF0gPSBsdmwgKyAxO1xuICAgIHRoaXMuYXVkaW8ucGxheSgndXBncmFkZScsIDAuMDUpO1xuICAgIHBlcnNpc3RTYXZlKHRoaXMuc2F2ZSk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZWQoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyUmFpbihkdXJhdGlvblNlYyA9IDI2KTogdm9pZCB7XG4gICAgdGhpcy53ZWF0aGVyID0gJ3JhaW4nO1xuICAgIHRoaXMud2VhdGhlclRpbWVyID0gZHVyYXRpb25TZWM7XG4gICAgdGhpcy5hdWRpby5zZXRSYWluSW50ZW5zaXR5KDEuMCk7XG4gICAgdGhpcy5jYWxsYmFja3Mub25TdGF0ZUNoYW5nZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBjbGVhcldlYXRoZXIoKTogdm9pZCB7XG4gICAgdGhpcy53ZWF0aGVyID0gJ2NsZWFyJztcbiAgICB0aGlzLndlYXRoZXJUaW1lciA9IDU1O1xuICAgIHRoaXMuYXVkaW8uc2V0UmFpbkludGVuc2l0eSgwLjApO1xuICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhdGVDaGFuZ2VkKCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcChkdDogbnVtYmVyLCBpc1BsYXlpbmc6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIWlzUGxheWluZykgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMudG9vbENvb2xkb3duID4gMCkge1xuICAgICAgdGhpcy50b29sQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLnRvb2xDb29sZG93biAtIGR0KTtcbiAgICB9XG5cbiAgICAvLyBEeW5hbWljIFdlYXRoZXIgQ3ljbGVcbiAgICB0aGlzLndlYXRoZXJUaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy53ZWF0aGVyVGltZXIgPD0gMCkge1xuICAgICAgaWYgKHRoaXMud2VhdGhlciA9PT0gJ2NsZWFyJykge1xuICAgICAgICB0aGlzLndlYXRoZXIgPSAncmFpbic7XG4gICAgICAgIHRoaXMud2VhdGhlclRpbWVyID0gMjIgKyBNYXRoLnJhbmRvbSgpICogMTI7XG4gICAgICAgIHRoaXMuYXVkaW8uc2V0UmFpbkludGVuc2l0eSgxLjApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy53ZWF0aGVyID0gJ2NsZWFyJztcbiAgICAgICAgdGhpcy53ZWF0aGVyVGltZXIgPSA0NiArIE1hdGgucmFuZG9tKCkgKiAyMjtcbiAgICAgICAgdGhpcy5hdWRpby5zZXRSYWluSW50ZW5zaXR5KDAuMCk7XG4gICAgICB9XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXRlQ2hhbmdlZCgpO1xuICAgIH1cblxuICAgIC8vIEF1dG9tYXRlZCBDb252ZXlvcnMgZHJvcHBpbmcgaXRlbXMgb3ZlciB0aGUgcGl0IHJpbVxuICAgIGNvbnN0IHJhaW5GYWN0b3IgPSB0aGlzLmdldFJhaW5TbG93ZG93bkZhY3RvcigpO1xuICAgIGlmICghdGhpcy5waXRDb21wbGV0ZWRQZW5kaW5nKSB7XG4gICAgICBmb3IgKGNvbnN0IGRlZiBvZiBBVVRPTUFUSU9OUykge1xuICAgICAgICBjb25zdCBsdmwgPSB0aGlzLnNhdmUuYXV0b21hdGlvbkxldmVsc1tkZWYuaWRdID8/IDA7XG4gICAgICAgIGlmIChsdmwgPD0gMCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IGJheSA9IHRoaXMud29ybGQuYXV0b21hdGlvbkJheXNbZGVmLmJheUluZGV4XTtcbiAgICAgICAgaWYgKCFiYXkpIGNvbnRpbnVlO1xuXG4gICAgICAgIGNvbnN0IGRyb3BzUGVyU2VjID0gZGVmLmJhc2VEcm9wc1BlclNlYyAqICgxICsgKGx2bCAtIDEpICogMC40MikgKiByYWluRmFjdG9yO1xuICAgICAgICBjb25zdCBhY2MgPSAodGhpcy5hdXRvQWNjdW11bGF0b3JzLmdldChkZWYuaWQpID8/IDApICsgZHQgKiBkcm9wc1BlclNlYztcbiAgICAgICAgaWYgKGFjYyA+PSAxLjApIHtcbiAgICAgICAgICB0aGlzLmF1dG9BY2N1bXVsYXRvcnMuc2V0KGRlZi5pZCwgYWNjIC0gTWF0aC5mbG9vcihhY2MpKTtcbiAgICAgICAgICBjb25zdCBtYXQgPSB0aGlzLnBpY2tSYW5kb21NYXRlcmlhbChkZWYuYmF5SW5kZXggPj0gMyk7XG4gICAgICAgICAgY29uc3QgdGlwID0gYmF5LmNodXRlVGlwO1xuICAgICAgICAgIGNvbnN0IGRpciA9IGJheS5pbndhcmREaXI7XG4gICAgICAgICAgY29uc3Qgc3BlZWQgPSAzLjIgKyBNYXRoLnJhbmRvbSgpICogMi4yO1xuICAgICAgICAgIHRoaXMuc3Bhd25GYWxsaW5nSXRlbShcbiAgICAgICAgICAgIHRpcC54ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC41LFxuICAgICAgICAgICAgdGlwLnksXG4gICAgICAgICAgICB0aXAueiArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNSxcbiAgICAgICAgICAgIGRpci54ICogc3BlZWQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjksXG4gICAgICAgICAgICAwLjggKyBNYXRoLnJhbmRvbSgpICogMC44LFxuICAgICAgICAgICAgZGlyLnogKiBzcGVlZCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuOSxcbiAgICAgICAgICAgIG1hdCxcbiAgICAgICAgICAgIGRlZi52YWx1ZU11bHRpcGxpZXIsXG4gICAgICAgICAgICB0cnVlXG4gICAgICAgICAgKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmF1dG9BY2N1bXVsYXRvcnMuc2V0KGRlZi5pZCwgYWNjKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN0ZXAgRmFsbGluZyBQaHlzaWNzXG4gICAgY29uc3QgZmlsbFN1cmZhY2VZID0gdGhpcy53b3JsZC5nZXRGaWxsU3VyZmFjZVkodGhpcy5zYXZlLnBpdEZpbGwgLyBNYXRoLm1heCgxLCB0aGlzLnNhdmUucGl0Q2FwYWNpdHkpKTtcbiAgICBjb25zdCBncmF2aXR5ID0gMjQuMDtcblxuICAgIGZvciAobGV0IGkgPSB0aGlzLmZhbGxpbmdJdGVtcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgaXQgPSB0aGlzLmZhbGxpbmdJdGVtc1tpXTtcbiAgICAgIGl0LnZ5IC09IGdyYXZpdHkgKiBkdDtcbiAgICAgIGl0LnggKz0gaXQudnggKiBkdDtcbiAgICAgIGl0LnkgKz0gaXQudnkgKiBkdDtcbiAgICAgIGl0LnogKz0gaXQudnogKiBkdDtcbiAgICAgIGl0LnJ4ICs9IGl0LnZyeCAqIGR0O1xuICAgICAgaXQucnkgKz0gaXQudnJ5ICogZHQ7XG4gICAgICBpdC5yeiArPSBpdC52cnogKiBkdDtcblxuICAgICAgY29uc3QgciA9IE1hdGguaHlwb3QoaXQueCwgaXQueik7XG4gICAgICBjb25zdCBpbnNpZGVQaXQgPSByIDwgUElUX1JJTV9SQURJVVMgLSAwLjQ7XG5cbiAgICAgIGlmIChpbnNpZGVQaXQpIHtcbiAgICAgICAgLy8gQm91bmNlIGdlbnRseSBvZmYgaW5uZXIgcGl0IHdhbGxzIGlmIHR1bWJsaW5nIG5lYXIgZWRnZVxuICAgICAgICBjb25zdCB3YWxsUiA9IFBJVF9SSU1fUkFESVVTICogKDAuOTQgKyBNYXRoLm1heCgwLCAoaXQueSAvIDI4KSAqIDAuMDUpKTtcbiAgICAgICAgaWYgKGl0LnkgPCAtMC41ICYmIHIgPiB3YWxsUiAtIDAuNikge1xuICAgICAgICAgIGNvbnN0IG54ID0gLWl0LnggLyBNYXRoLm1heChyLCAwLjAwMSk7XG4gICAgICAgICAgY29uc3QgbnogPSAtaXQueiAvIE1hdGgubWF4KHIsIDAuMDAxKTtcbiAgICAgICAgICBpdC54ID0gLW54ICogKHdhbGxSIC0gMC42KTtcbiAgICAgICAgICBpdC56ID0gLW56ICogKHdhbGxSIC0gMC42KTtcbiAgICAgICAgICBpdC52eCA9IG54ICogTWF0aC5hYnMoaXQudngpICogMC41ICsgbnggKiAxLjU7XG4gICAgICAgICAgaXQudnogPSBueiAqIE1hdGguYWJzKGl0LnZ6KSAqIDAuNSArIG56ICogMS41O1xuICAgICAgICB9XG5cbiAgICAgICAgLy8gSGl0IHRoZSBkeW5hbWljIHJpc2luZyBwaXQgZmlsbCBmbG9vciFcbiAgICAgICAgaWYgKGl0LnkgPD0gZmlsbFN1cmZhY2VZICsgMC4zNSkge1xuICAgICAgICAgIHRoaXMud29ybGQucmVsZWFzZUl0ZW1NZXNoKGl0Lm1lc2hJbmRleCk7XG4gICAgICAgICAgdGhpcy5mYWxsaW5nSXRlbXMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgIHRoaXMuY3JlZGl0SXRlbUltcGFjdChpdCwgdHJ1ZSk7XG4gICAgICAgICAgY29udGludWU7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIE91dHNpZGUgdGhlIHBpdDogaWYgaXQgaGl0cyB0aGUgb3V0ZXIgZ3JvdW5kLCByb2xsL3B1bGwgaW53YXJkIG9yIGNsZWFuIHVwXG4gICAgICAgIGlmIChpdC55IDw9IDAuMykge1xuICAgICAgICAgIGl0LnkgPSAwLjM7XG4gICAgICAgICAgaXQudnkgPSBNYXRoLmFicyhpdC52eSkgKiAwLjI1O1xuICAgICAgICAgIC8vIE51ZGdlIGl0ZW1zIGRyb3BwZWQgbmVhciB0aGUgbGlwIG92ZXIgaW50byB0aGUgcGl0XG4gICAgICAgICAgaWYgKHIgPCBQSVRfUklNX1JBRElVUyArIDMuMikge1xuICAgICAgICAgICAgY29uc3QgbnggPSAtaXQueCAvIE1hdGgubWF4KHIsIDAuMDAxKTtcbiAgICAgICAgICAgIGNvbnN0IG56ID0gLWl0LnogLyBNYXRoLm1heChyLCAwLjAwMSk7XG4gICAgICAgICAgICBpdC52eCA9IG54ICogNS4yO1xuICAgICAgICAgICAgaXQudnogPSBueiAqIDUuMjtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy53b3JsZC5yZWxlYXNlSXRlbU1lc2goaXQubWVzaEluZGV4KTtcbiAgICAgICAgICAgIHRoaXMuZmFsbGluZ0l0ZW1zLnNwbGljZShpLCAxKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLndvcmxkLnN5bmNGYWxsaW5nSXRlbXModGhpcy5mYWxsaW5nSXRlbXMpO1xuICB9XG59XG4iLCAiaW1wb3J0IHtcbiAgQVVUT01BVElPTlMsXG4gIEdFQVJfVVBHUkFERVMsXG4gIExlZGdlclRhYixcbiAgTUFURVJJQUxTLFxuICBUT09MX1VQR1JBREVTLFxuICBUb29sSWQsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgVHljb29uU2ltdWxhdGlvbiB9IGZyb20gJy4vc2ltdWxhdGlvbic7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlIb29rcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0VG9vbDogKHRvb2w6IFRvb2xJZCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVMZWRnZXI6IChmb3JjZT86IGJvb2xlYW4pID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25OZXh0UGl0VGllcjogKCkgPT4gdm9pZDtcbiAgb25CdXlBdXRvbWF0aW9uOiAoaWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25CdXlNYXRlcmlhbDogKGlkOiBzdHJpbmcpID0+IHZvaWQ7XG4gIG9uQnV5VG9vbFVwZ3JhZGU6IChpZDogVG9vbElkKSA9PiB2b2lkO1xuICBvbkJ1eUdlYXJVcGdyYWRlOiAoaWQ6ICdyYWluR2VhcicgfCAndmFsdWVCb29zdCcpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBHYW1lVUkge1xuICBwdWJsaWMgbGVkZ2VyT3BlbiA9IGZhbHNlO1xuICBwdWJsaWMgYWN0aXZlVGFiOiBMZWRnZXJUYWIgPSAnYXV0b21hdGlvbic7XG5cbiAgcHJpdmF0ZSByZWFkb25seSB0aXRsZVNjcmVlbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1zY3JlZW4nKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBodWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY3Jvc3NoYWlyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nyb3NzaGFpcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGNvbnRleHRQcm9tcHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udGV4dC1wcm9tcHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBjYXNoUG9wdXBzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Nhc2gtcG9wdXBzJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbGVkZ2VyTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGVkZ2VyLW1vZGFsJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgbGVkZ2VyQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZWRnZXItYm9keScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGxlZGdlckNhc2ggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGVkZ2VyLWNhc2gnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzdGFnZUJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFnZS1iYW5uZXInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBzdGFnZUJhbm5lck1zZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFnZS1iYW5uZXItbXNnJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBodWRDYXNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jYXNoJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkUmF0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcmF0ZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZFBpdFRpZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXBpdC10aWVyJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkRmlsbFBjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZmlsbC1wY3QnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRGaWxsQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1maWxsLWJhcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZFdlYXRoZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXdlYXRoZXInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVDb250cm9sc0hpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtY29udHJvbHMtaGludCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgdG9vbFNsb3RzID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnRvb2wtc2xvdCcpKTtcbiAgcHJpdmF0ZSByZWFkb25seSBsZWRnZXJUYWJzID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLmxlZGdlci10YWInKSk7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBzaW06IFR5Y29vblNpbXVsYXRpb247XG4gIHByaXZhdGUgcmVhZG9ubHkgaG9va3M6IFVJSG9va3M7XG5cbiAgY29uc3RydWN0b3Ioc2ltOiBUeWNvb25TaW11bGF0aW9uLCBob29rczogVUlIb29rcykge1xuICAgIHRoaXMuc2ltID0gc2ltO1xuICAgIHRoaXMuaG9va3MgPSBob29rcztcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZURldmljZUNvcHkoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRGV2aWNlQ29weSgpOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICBpZiAoaXNDb2Fyc2UgJiYgdGhpcy50aXRsZUNvbnRyb2xzSGludCkge1xuICAgICAgdGhpcy50aXRsZUNvbnRyb2xzSGludC5pbm5lckhUTUwgPVxuICAgICAgICAnPHNwYW4+PGI+U3RpY2s8L2I+IE1vdmU8L3NwYW4+PHNwYW4+PGI+RHJhZzwvYj4gTG9vazwvc3Bhbj48c3Bhbj48Yj5EUk9QPC9iPiBEdW1wPC9zcGFuPjxzcGFuPjxiPkxFREdFUjwvYj4gU2hvcDwvc3Bhbj4nO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBidG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuaG9va3Mub25TdGFydCgpKTtcblxuICAgIGNvbnN0IGJ0bkxlZGdlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbGVkZ2VyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgYnRuTGVkZ2VyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICB0aGlzLmhvb2tzLm9uVG9nZ2xlTGVkZ2VyKCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBidG5MZWRnZXJDbG9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbGVkZ2VyLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgYnRuTGVkZ2VyQ2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhvb2tzLm9uVG9nZ2xlTGVkZ2VyKGZhbHNlKSk7XG5cbiAgICB0aGlzLmNvbnRleHRQcm9tcHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHRoaXMuaG9va3Mub25Ub2dnbGVMZWRnZXIodHJ1ZSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHRoaXMuaG9va3Mub25Ub2dnbGVNdXRlKCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBidG5OZXh0UGl0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LXBpdCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIGJ0bk5leHRQaXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YWdlQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ29wZW4nKTtcbiAgICAgIHRoaXMuaG9va3Mub25OZXh0UGl0VGllcigpO1xuICAgIH0pO1xuXG4gICAgZm9yIChjb25zdCBzbG90IG9mIHRoaXMudG9vbFNsb3RzKSB7XG4gICAgICBzbG90LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgY29uc3QgdCA9IHNsb3QuZGF0YXNldC50b29sIGFzIFRvb2xJZDtcbiAgICAgICAgaWYgKHQpIHRoaXMuaG9va3Mub25TZWxlY3RUb29sKHQpO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCB0YWIgb2YgdGhpcy5sZWRnZXJUYWJzKSB7XG4gICAgICB0YWIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IG5leHQgPSB0YWIuZGF0YXNldC50YWIgYXMgTGVkZ2VyVGFiO1xuICAgICAgICBpZiAoIW5leHQpIHJldHVybjtcbiAgICAgICAgdGhpcy5hY3RpdmVUYWIgPSBuZXh0O1xuICAgICAgICBmb3IgKGNvbnN0IGVsIG9mIHRoaXMubGVkZ2VyVGFicykge1xuICAgICAgICAgIGVsLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGVsLmRhdGFzZXQudGFiID09PSBuZXh0KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnJlbmRlckxlZGdlcigpO1xuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldFBsYXlpbmcoYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZVNjcmVlbi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBhY3RpdmUpO1xuICAgIHRoaXMuaHVkLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGFjdGl2ZSk7XG4gICAgdGhpcy5jcm9zc2hhaXIuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgYWN0aXZlICYmICF0aGlzLmxlZGdlck9wZW4pO1xuICB9XG5cbiAgcHVibGljIHNldExlZGdlck9wZW4ob3BlbjogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubGVkZ2VyT3BlbiA9IG9wZW47XG4gICAgdGhpcy5sZWRnZXJNb2RhbC5jbGFzc0xpc3QudG9nZ2xlKCdvcGVuJywgb3Blbik7XG4gICAgdGhpcy5jcm9zc2hhaXIuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgIW9wZW4gJiYgdGhpcy5odWQuY2xhc3NMaXN0LmNvbnRhaW5zKCdhY3RpdmUnKSk7XG4gICAgaWYgKG9wZW4pIHtcbiAgICAgIHRoaXMucmVuZGVyTGVkZ2VyKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldFJlZ2lzdGVyUHJvbXB0VmlzaWJsZSh2aXNpYmxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5jb250ZXh0UHJvbXB0LmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCB2aXNpYmxlICYmICF0aGlzLmxlZGdlck9wZW4pO1xuICB9XG5cbiAgcHVibGljIHNldE11dGVkU3RhdGUobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTRlggT0ZGJyA6ICdTRlggT04nO1xuICAgIHRoaXMuYnRuTXV0ZS5jbGFzc0xpc3QudG9nZ2xlKCdtdXRlZCcsIG11dGVkKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93U3RhZ2VDb21wbGV0ZSh0aWVyOiBudW1iZXIsIGJvbnVzQ2FzaDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGFnZUJhbm5lck1zZy50ZXh0Q29udGVudCA9IGBQaXQgVGllciAke3RpZXJ9IGlzIDEwMCUgZmlsbGVkISBTaXRlIENvbXBsZXRpb24gQm9udXM6ICskJHt0aGlzLmZvcm1hdE1vbmV5KGJvbnVzQ2FzaCl9LiBSZWFkeSB0byBleGNhdmF0ZSBhIGRlZXBlciwgcmljaGVyIGFieXNzP2A7XG4gICAgdGhpcy5zdGFnZUJhbm5lci5jbGFzc0xpc3QuYWRkKCdvcGVuJyk7XG4gIH1cblxuICBwdWJsaWMgc3Bhd25DYXNoUG9wdXAoYW1vdW50OiBudW1iZXIsIGZyb21BdXRvOiBib29sZWFuKTogdm9pZCB7XG4gICAgLy8gS2VlcCBwb3B1cCBET00gY2xlYW4gJiByZWFkYWJsZVxuICAgIGlmICh0aGlzLmNhc2hQb3B1cHMuY2hpbGRFbGVtZW50Q291bnQgPiA0KSByZXR1cm47XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBlbC5jbGFzc05hbWUgPSAnY2FzaC1wb3B1cCc7XG4gICAgZWwudGV4dENvbnRlbnQgPSBmcm9tQXV0byA/IGArJCR7dGhpcy5mb3JtYXRNb25leShhbW91bnQpfSBBVVRPYCA6IGArJCR7dGhpcy5mb3JtYXRNb25leShhbW91bnQpfWA7XG4gICAgaWYgKGZyb21BdXRvKSB7XG4gICAgICBlbC5zdHlsZS5mb250U2l6ZSA9ICcxNnB4JztcbiAgICAgIGVsLnN0eWxlLmNvbG9yID0gJyNmZmQxNWMnO1xuICAgIH1cbiAgICB0aGlzLmNhc2hQb3B1cHMuYXBwZW5kQ2hpbGQoZWwpO1xuICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IGVsLnJlbW92ZSgpLCA5MDApO1xuICB9XG5cbiAgcHVibGljIGZvcm1hdE1vbmV5KG46IG51bWJlcik6IHN0cmluZyB7XG4gICAgaWYgKG4gPj0gMV8wMDBfMDAwKSByZXR1cm4gYCR7KG4gLyAxXzAwMF8wMDApLnRvRml4ZWQoMil9TWA7XG4gICAgaWYgKG4gPj0gMTBfMDAwKSByZXR1cm4gYCR7KG4gLyAxXzAwMCkudG9GaXhlZCgxKX1LYDtcbiAgICByZXR1cm4gTWF0aC5mbG9vcihuKS50b0xvY2FsZVN0cmluZygnZW4tVVMnKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVIdWQoKTogdm9pZCB7XG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnNhdmU7XG4gICAgY29uc3QgY2FzaFRleHQgPSBgJCR7dGhpcy5mb3JtYXRNb25leShzLmNhc2gpfWA7XG4gICAgdGhpcy5odWRDYXNoLnRleHRDb250ZW50ID0gY2FzaFRleHQ7XG4gICAgdGhpcy5sZWRnZXJDYXNoLnRleHRDb250ZW50ID0gY2FzaFRleHQ7XG5cbiAgICBjb25zdCBhdXRvUmF0ZSA9IHRoaXMuc2ltLmdldEF1dG9DYXNoUGVyU2VjKCk7XG4gICAgdGhpcy5odWRSYXRlLnRleHRDb250ZW50ID0gYEF1dG86ICQke2F1dG9SYXRlID49IDEwID8gTWF0aC5yb3VuZChhdXRvUmF0ZSkgOiBhdXRvUmF0ZS50b0ZpeGVkKDEpfS9zYDtcblxuICAgIGNvbnN0IHBjdCA9IHRoaXMuc2ltLmdldEZpbGxQZXJjZW50KCk7XG4gICAgdGhpcy5odWRQaXRUaWVyLnRleHRDb250ZW50ID0gYFBJVCBUSUVSICR7cy5waXRUaWVyfWA7XG4gICAgdGhpcy5odWRGaWxsUGN0LnRleHRDb250ZW50ID0gYCR7cGN0LnRvRml4ZWQoMSl9JWA7XG4gICAgdGhpcy5odWRGaWxsQmFyLnN0eWxlLndpZHRoID0gYCR7cGN0fSVgO1xuXG4gICAgY29uc3QgaXNSYWluID0gdGhpcy5zaW0ud2VhdGhlciA9PT0gJ3JhaW4nO1xuICAgIHRoaXMuaHVkV2VhdGhlci5jbGFzc0xpc3QudG9nZ2xlKCdzdG9ybScsIGlzUmFpbik7XG4gICAgaWYgKGlzUmFpbikge1xuICAgICAgY29uc3Qgc2xvdyA9IHRoaXMuc2ltLmdldFJhaW5TbG93ZG93blBjdCgpO1xuICAgICAgdGhpcy5odWRXZWF0aGVyLmlubmVySFRNTCA9IGA8c3Bhbj5IRUFWWSBSQUlOIFx1MDBCNyBTTElDSzwvc3Bhbj48c3Bhbj4tJHtzbG93fSUgRFJPUCBTUEVFRDwvc3Bhbj5gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmh1ZFdlYXRoZXIuaW5uZXJIVE1MID0gYDxzcGFuPkNMRUFSIFNLSUVTPC9zcGFuPjxzcGFuPkRST1AgU1BFRUQgMTAwJTwvc3Bhbj5gO1xuICAgIH1cblxuICAgIGZvciAoY29uc3Qgc2xvdCBvZiB0aGlzLnRvb2xTbG90cykge1xuICAgICAgY29uc3QgaWQgPSBzbG90LmRhdGFzZXQudG9vbCBhcyBUb29sSWQ7XG4gICAgICBzbG90LmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgaWQgPT09IHMuYWN0aXZlVG9vbCk7XG4gICAgICBjb25zdCB0aWVyRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgdG9vbC10aWVyLSR7aWR9YCk7XG4gICAgICBpZiAodGllckVsKSB0aWVyRWwudGV4dENvbnRlbnQgPSBgTHYuJHtzLnRvb2xMZXZlbHNbaWRdID8/IDF9YDtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5sZWRnZXJPcGVuKSB7XG4gICAgICB0aGlzLnJlZnJlc2hMZWRnZXJBZmZvcmRhYmlsaXR5KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoTGVkZ2VyQWZmb3JkYWJpbGl0eSgpOiB2b2lkIHtcbiAgICBjb25zdCBjYXNoID0gdGhpcy5zaW0uc2F2ZS5jYXNoO1xuICAgIGNvbnN0IGJ1dHRvbnMgPSB0aGlzLmxlZGdlckJvZHkucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J1dHRvbltkYXRhLWNvc3RdJyk7XG4gICAgZm9yIChjb25zdCBidG4gb2YgYnV0dG9ucykge1xuICAgICAgY29uc3QgY29zdCA9IE51bWJlcihidG4uZGF0YXNldC5jb3N0KTtcbiAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUoY29zdCkpIHtcbiAgICAgICAgYnRuLmRpc2FibGVkID0gY2FzaCA8IGNvc3Q7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlckxlZGdlcigpOiB2b2lkIHtcbiAgICB0aGlzLmxlZGdlckJvZHkuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3QgcyA9IHRoaXMuc2ltLnNhdmU7XG5cbiAgICBpZiAodGhpcy5hY3RpdmVUYWIgPT09ICdhdXRvbWF0aW9uJykge1xuICAgICAgZm9yIChjb25zdCBkZWYgb2YgQVVUT01BVElPTlMpIHtcbiAgICAgICAgY29uc3QgbHZsID0gcy5hdXRvbWF0aW9uTGV2ZWxzW2RlZi5pZF0gPz8gMDtcbiAgICAgICAgY29uc3QgbWF4ZWQgPSBsdmwgPj0gZGVmLm1heExldmVsO1xuICAgICAgICBjb25zdCBjb3N0ID0gdGhpcy5zaW0uZ2V0QXV0b21hdGlvbkNvc3QoZGVmLmlkKTtcbiAgICAgICAgY29uc3QgcmF0ZSA9IChkZWYuYmFzZURyb3BzUGVyU2VjICogKDEgKyBNYXRoLm1heCgwLCBsdmwgLSAxKSAqIDAuNDIpKS50b0ZpeGVkKDEpO1xuICAgICAgICBjb25zdCBjYXJkID0gdGhpcy5jcmVhdGVDYXJkKFxuICAgICAgICAgIGRlZi5uYW1lLFxuICAgICAgICAgIGx2bCA9PT0gMCA/ICdVTkJVSUxUJyA6IGBMVi4ke2x2bH0vJHtkZWYubWF4TGV2ZWx9YCxcbiAgICAgICAgICBkZWYuZGVzY3JpcHRpb24sXG4gICAgICAgICAgbHZsID09PSAwXG4gICAgICAgICAgICA/IGBJbnN0YWxscyBCYXkgIyR7ZGVmLmJheUluZGV4ICsgMX0gKCR7ZGVmLmJhc2VEcm9wc1BlclNlYy50b0ZpeGVkKDEpfSBkcm9wcy9zKWBcbiAgICAgICAgICAgIDogYEFjdGl2ZSBCYXkgIyR7ZGVmLmJheUluZGV4ICsgMX0gXHUwMEI3ICR7cmF0ZX0gZHJvcHMvcyBcdTAwQjcgJHtkZWYudmFsdWVNdWx0aXBsaWVyfXggdmFsdWVgLFxuICAgICAgICAgIG1heGVkID8gJ01BWCBMRVZFTCcgOiBsdmwgPT09IDAgPyBgQlVJTEQgXHUwMEI3ICQke3RoaXMuZm9ybWF0TW9uZXkoY29zdCl9YCA6IGBVUEdSQURFIFx1MDBCNyAkJHt0aGlzLmZvcm1hdE1vbmV5KGNvc3QpfWAsXG4gICAgICAgICAgY29zdCxcbiAgICAgICAgICBtYXhlZCxcbiAgICAgICAgICAoKSA9PiB0aGlzLmhvb2tzLm9uQnV5QXV0b21hdGlvbihkZWYuaWQpXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMubGVkZ2VyQm9keS5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlVGFiID09PSAnbWF0ZXJpYWxzJykge1xuICAgICAgZm9yIChjb25zdCBkZWYgb2YgTUFURVJJQUxTKSB7XG4gICAgICAgIGNvbnN0IG93bmVkID0gcy51bmxvY2tlZE1hdGVyaWFscy5pbmNsdWRlcyhkZWYuaWQpO1xuICAgICAgICBjb25zdCBjYXJkID0gdGhpcy5jcmVhdGVDYXJkKFxuICAgICAgICAgIGRlZi5uYW1lLFxuICAgICAgICAgIG93bmVkID8gJ1VOTE9DS0VEJyA6ICdERUxJVkVSWScsXG4gICAgICAgICAgZGVmLmRlc2NyaXB0aW9uLFxuICAgICAgICAgIGBCYXNlIFBheW91dDogJCR7ZGVmLmNhc2hWYWx1ZX0vaXRlbSBcdTAwQjcgUGl0IEZpbGw6ICske2RlZi5maWxsQW1vdW50fWAsXG4gICAgICAgICAgb3duZWQgPyAnQUNUSVZFIElOIExPQURTJyA6IGBVTkxPQ0sgXHUwMEI3ICQke3RoaXMuZm9ybWF0TW9uZXkoZGVmLmNvc3QpfWAsXG4gICAgICAgICAgZGVmLmNvc3QsXG4gICAgICAgICAgb3duZWQsXG4gICAgICAgICAgKCkgPT4gdGhpcy5ob29rcy5vbkJ1eU1hdGVyaWFsKGRlZi5pZClcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5sZWRnZXJCb2R5LmFwcGVuZENoaWxkKGNhcmQpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBmb3IgKGNvbnN0IGRlZiBvZiBUT09MX1VQR1JBREVTKSB7XG4gICAgICAgIGNvbnN0IGx2bCA9IHMudG9vbExldmVsc1tkZWYuaWRdID8/IDE7XG4gICAgICAgIGNvbnN0IG1heGVkID0gbHZsID49IGRlZi5tYXhMZXZlbDtcbiAgICAgICAgY29uc3QgY29zdCA9IHRoaXMuc2ltLmdldFRvb2xDb3N0KGRlZi5pZCk7XG4gICAgICAgIGNvbnN0IHRpZXJOYW1lID0gZGVmLnRpZXJOYW1lc1tNYXRoLm1pbihsdmwgLSAxLCBkZWYudGllck5hbWVzLmxlbmd0aCAtIDEpXTtcbiAgICAgICAgY29uc3QgY2FyZCA9IHRoaXMuY3JlYXRlQ2FyZChcbiAgICAgICAgICBgJHtkZWYubmFtZX1gLFxuICAgICAgICAgIGBMVi4ke2x2bH0vJHtkZWYubWF4TGV2ZWx9YCxcbiAgICAgICAgICBkZWYuZGVzY3JpcHRpb24sXG4gICAgICAgICAgYEN1cnJlbnQ6ICR7dGllck5hbWV9YCxcbiAgICAgICAgICBtYXhlZCA/ICdNQVggVElFUicgOiBgVVBHUkFERSBcdTAwQjcgJCR7dGhpcy5mb3JtYXRNb25leShjb3N0KX1gLFxuICAgICAgICAgIGNvc3QsXG4gICAgICAgICAgbWF4ZWQsXG4gICAgICAgICAgKCkgPT4gdGhpcy5ob29rcy5vbkJ1eVRvb2xVcGdyYWRlKGRlZi5pZClcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5sZWRnZXJCb2R5LmFwcGVuZENoaWxkKGNhcmQpO1xuICAgICAgfVxuICAgICAgZm9yIChjb25zdCBkZWYgb2YgR0VBUl9VUEdSQURFUykge1xuICAgICAgICBjb25zdCBsdmwgPSBzLmdlYXJMZXZlbHNbZGVmLmlkXSA/PyAwO1xuICAgICAgICBjb25zdCBtYXhlZCA9IGx2bCA+PSBkZWYubWF4TGV2ZWw7XG4gICAgICAgIGNvbnN0IGNvc3QgPSB0aGlzLnNpbS5nZXRHZWFyQ29zdChkZWYuaWQpO1xuICAgICAgICBjb25zdCBzdGF0VGV4dCA9XG4gICAgICAgICAgZGVmLmlkID09PSAncmFpbkdlYXInXG4gICAgICAgICAgICA/IGBSYWluIFNsb3dkb3duOiAtJHt0aGlzLnNpbS5nZXRSYWluU2xvd2Rvd25QY3QoKX0lIGluIHN0b3Jtc2BcbiAgICAgICAgICAgIDogYENhc2ggTXVsdGlwbGllcjogJHt0aGlzLnNpbS5nZXRWYWx1ZU11bHRpcGxpZXIoKS50b0ZpeGVkKDIpfXhgO1xuICAgICAgICBjb25zdCBjYXJkID0gdGhpcy5jcmVhdGVDYXJkKFxuICAgICAgICAgIGRlZi5uYW1lLFxuICAgICAgICAgIGBMVi4ke2x2bH0vJHtkZWYubWF4TGV2ZWx9YCxcbiAgICAgICAgICBkZWYuZGVzY3JpcHRpb24sXG4gICAgICAgICAgc3RhdFRleHQsXG4gICAgICAgICAgbWF4ZWQgPyAnTUFYIExFVkVMJyA6IGBCVVkgXHUwMEI3ICQke3RoaXMuZm9ybWF0TW9uZXkoY29zdCl9YCxcbiAgICAgICAgICBjb3N0LFxuICAgICAgICAgIG1heGVkLFxuICAgICAgICAgICgpID0+IHRoaXMuaG9va3Mub25CdXlHZWFyVXBncmFkZShkZWYuaWQpXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMubGVkZ2VyQm9keS5hcHBlbmRDaGlsZChjYXJkKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUNhcmQoXG4gICAgdGl0bGU6IHN0cmluZyxcbiAgICBiYWRnZTogc3RyaW5nLFxuICAgIGRlc2M6IHN0cmluZyxcbiAgICBzdGF0OiBzdHJpbmcsXG4gICAgYnRuVGV4dDogc3RyaW5nLFxuICAgIGNvc3Q6IG51bWJlcixcbiAgICBtYXhlZDogYm9vbGVhbixcbiAgICBvbkNsaWNrOiAoKSA9PiB2b2lkXG4gICk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBjYXJkID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgY2FyZC5jbGFzc05hbWUgPSBtYXhlZCA/ICd1cGdyYWRlLWNhcmQgbWF4ZWQnIDogJ3VwZ3JhZGUtY2FyZCc7XG5cbiAgICBjYXJkLmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLXRvcFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLW5hbWVcIj4ke3RpdGxlfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLWx2bFwiPiR7YmFkZ2V9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidXBncmFkZS1kZXNjXCI+JHtkZXNjfTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgICA8ZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidXBncmFkZS1zdGF0XCI+JHtzdGF0fTwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgIGJ0bi5jbGFzc05hbWUgPSAndXBncmFkZS1idXktYnRuJztcbiAgICBidG4udGV4dENvbnRlbnQgPSBidG5UZXh0O1xuICAgIGlmIChtYXhlZCkge1xuICAgICAgYnRuLmRpc2FibGVkID0gdHJ1ZTtcbiAgICB9IGVsc2Uge1xuICAgICAgYnRuLmRhdGFzZXQuY29zdCA9IFN0cmluZyhjb3N0KTtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9IHRoaXMuc2ltLnNhdmUuY2FzaCA8IGNvc3Q7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIG9uQ2xpY2soKTtcbiAgICAgICAgdGhpcy5yZW5kZXJMZWRnZXIoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgICBjYXJkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgcmV0dXJuIGNhcmQ7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBVUEsS0FBQyxXQUFXO0FBRVY7QUFTQSxVQUFJQSxnQkFBZSxXQUFXO0FBQzVCLGFBQUssS0FBSztBQUFBLE1BQ1o7QUFDQSxNQUFBQSxjQUFhLFlBQVk7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBS3ZCLE1BQU0sV0FBVztBQUNmLGNBQUksT0FBTyxRQUFRQztBQUduQixlQUFLLFdBQVc7QUFHaEIsZUFBSyxrQkFBa0IsQ0FBQztBQUN4QixlQUFLLGdCQUFnQjtBQUdyQixlQUFLLFVBQVUsQ0FBQztBQUNoQixlQUFLLFNBQVMsQ0FBQztBQUNmLGVBQUssU0FBUztBQUNkLGVBQUssVUFBVTtBQUNmLGVBQUssZ0JBQWdCO0FBQ3JCLGVBQUssYUFBYyxPQUFPLFdBQVcsZUFBZSxPQUFPLFlBQWEsT0FBTyxZQUFZO0FBRzNGLGVBQUssYUFBYTtBQUNsQixlQUFLLFVBQVU7QUFDZixlQUFLLGdCQUFnQjtBQUNyQixlQUFLLGNBQWM7QUFDbkIsZUFBSyxNQUFNO0FBR1gsZUFBSyxhQUFhO0FBR2xCLGVBQUssT0FBTztBQUVaLGlCQUFPO0FBQUEsUUFDVDtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQSxRQU9BLFFBQVEsU0FBUyxLQUFLO0FBQ3BCLGNBQUksT0FBTyxRQUFRQTtBQUNuQixnQkFBTSxXQUFXLEdBQUc7QUFHcEIsY0FBSSxDQUFDLEtBQUssS0FBSztBQUNiLDhCQUFrQjtBQUFBLFVBQ3BCO0FBRUEsY0FBSSxPQUFPLFFBQVEsZUFBZSxPQUFPLEtBQUssT0FBTyxHQUFHO0FBQ3RELGlCQUFLLFVBQVU7QUFHZixnQkFBSSxLQUFLLFFBQVE7QUFDZixxQkFBTztBQUFBLFlBQ1Q7QUFHQSxnQkFBSSxLQUFLLGVBQWU7QUFDdEIsbUJBQUssV0FBVyxLQUFLLGVBQWUsS0FBS0Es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TUFBTSxhQUFhLEdBQUcsTUFBTSxNQUFNLGFBQWEsQ0FBQztBQUFBLEVBQzNFO0FBQUEsRUFDQSxnQkFBc0I7QUFDcEIsV0FBTyxPQUFPLEdBQUcsTUFBTSxHQUFHLE1BQU0sQ0FBQztBQUFBLEVBQ25DO0FBQ0Y7QUFDQSxPQUFPLE9BQU87QUFHZCxJQUFNLFFBQVEsSUFBVSxhQUFNO0FBQzlCLFNBQVMsUUFBUSxNQUFxQjtBQUNwQyx3QkFBc0IsT0FBTztBQUM3QixRQUFNLE9BQU8sSUFBSTtBQUNqQixRQUFNLEtBQUssS0FBSyxJQUFJLE1BQU0sU0FBUyxHQUFHLElBQUk7QUFDMUMsTUFBSSxDQUFDLFFBQVE7QUFDWCxhQUFTLEVBQUU7QUFBQSxFQUNiO0FBQ0EsV0FBUyxPQUFPLE9BQU8sTUFBTTtBQUMvQjtBQUNBLHNCQUFzQixPQUFPOyIsCiAgIm5hbWVzIjogWyJIb3dsZXJHbG9iYWwiLCAiSG93bGVyIiwgImUiLCAiaSIsICJhdWRpbyIsICJIb3dsIiwgIlNvdW5kIiwgIlRIUkVFIiwgIlRIUkVFIiwgInNjZW5lIiwgImVsYXBzZWQiLCAiY2FtZXJhIiwgImNhbnZhcyIsICJUSFJFRSIsICJ3b3JsZCIsICJhdWRpbyIsICJzaW0iXQp9Cg==
