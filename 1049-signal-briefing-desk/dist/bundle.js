(() => {
  // ../home/sandbox/node_modules/gsap/gsap-core.js
  function _assertThisInitialized(self) {
    if (self === void 0) {
      throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
    }
    return self;
  }
  function _inheritsLoose(subClass, superClass) {
    subClass.prototype = Object.create(superClass.prototype);
    subClass.prototype.constructor = subClass;
    subClass.__proto__ = superClass;
  }
  var _config = {
    autoSleep: 120,
    force3D: "auto",
    nullTargetWarn: 1,
    units: {
      lineHeight: ""
    }
  };
  var _defaults = {
    duration: 0.5,
    overwrite: false,
    delay: 0
  };
  var _suppressOverwrites;
  var _reverting;
  var _context;
  var _bigNum = 1e8;
  var _tinyNum = 1 / _bigNum;
  var _2PI = Math.PI * 2;
  var _HALF_PI = _2PI / 4;
  var _gsID = 0;
  var _sqrt = Math.sqrt;
  var _cos = Math.cos;
  var _sin = Math.sin;
  var _isString = function _isString2(value) {
    return typeof value === "string";
  };
  var _isFunction = function _isFunction2(value) {
    return typeof value === "function";
  };
  var _isNumber = function _isNumber2(value) {
    return typeof value === "number";
  };
  var _isUndefined = function _isUndefined2(value) {
    return typeof value === "undefined";
  };
  var _isObject = function _isObject2(value) {
    return typeof value === "object";
  };
  var _isNotFalse = function _isNotFalse2(value) {
    return value !== false;
  };
  var _windowExists = function _windowExists2() {
    return typeof window !== "undefined";
  };
  var _isFuncOrString = function _isFuncOrString2(value) {
    return _isFunction(value) || _isString(value);
  };
  var _isTypedArray = typeof ArrayBuffer === "function" && ArrayBuffer.isView || function() {
  };
  var _isArray = Array.isArray;
  var _randomExp = /random\([^)]+\)/g;
  var _commaDelimExp = /,\s*/g;
  var _strictNumExp = /(?:-?\.?\d|\.)+/gi;
  var _numExp = /[-+=.]*\d+[.e\-+]*\d*[e\-+]*\d*/g;
  var _numWithUnitExp = /[-+=.]*\d+[.e-]*\d*[a-z%]*/g;
  var _complexStringNumExp = /[-+=.]*\d+\.?\d*(?:e-|e\+)?\d*/gi;
  var _relExp = /[+-]=-?[.\d]+/;
  var _delimitedValueExp = /[^,'"\[\]\s]+/gi;
  var _unitExp = /^[+\-=e\s\d]*\d+[.\d]*([a-z]*|%)\s*$/i;
  var _globalTimeline;
  var _win;
  var _coreInitted;
  var _doc;
  var _globals = {};
  var _installScope = {};
  var _coreReady;
  var _install = function _install2(scope) {
    return (_installScope = _merge(scope, _globals)) && gsap;
  };
  var _missingPlugin = function _missingPlugin2(property, value) {
    return console.warn("Invalid property", property, "set to", value, "Missing plugin? gsap.registerPlugin()");
  };
  var _warn = function _warn2(message, suppress) {
    return !suppress && console.warn(message);
  };
  var _addGlobal = function _addGlobal2(name, obj) {
    return name && (_globals[name] = obj) && _installScope && (_installScope[name] = obj) || _globals;
  };
  var _emptyFunc = function _emptyFunc2() {
    return 0;
  };
  var _startAtRevertConfig = {
    suppressEvents: true,
    isStart: true,
    kill: false
  };
  var _revertConfigNoKill = {
    suppressEvents: true,
    kill: false
  };
  var _revertConfig = {
    suppressEvents: true
  };
  var _reservedProps = {};
  var _lazyTweens = [];
  var _lazyLookup = {};
  var _lastRenderedFrame;
  var _plugins = {};
  var _effects = {};
  var _nextGCFrame = 30;
  var _harnessPlugins = [];
  var _callbackNames = "";
  var _harness = function _harness2(targets) {
    var target = targets[0], harnessPlugin, i;
    _isObject(target) || _isFunction(target) || (targets = [targets]);
    if (!(harnessPlugin = (target._gsap || {}).harness)) {
      i = _harnessPlugins.length;
      while (i-- && !_harnessPlugins[i].targetTest(target)) {
      }
      harnessPlugin = _harnessPlugins[i];
    }
    i = targets.length;
    while (i--) {
      targets[i] && (targets[i]._gsap || (targets[i]._gsap = new GSCache(targets[i], harnessPlugin))) || targets.splice(i, 1);
    }
    return targets;
  };
  var _getCache = function _getCache2(target) {
    return target._gsap || _harness(toArray(target))[0]._gsap;
  };
  var _getProperty = function _getProperty2(target, property, v) {
    return (v = target[property]) && _isFunction(v) ? target[property]() : _isUndefined(v) && target.getAttribute && target.getAttribute(property) || v;
  };
  var _forEachName = function _forEachName2(names, func) {
    return (names = names.split(",")).forEach(func) || names;
  };
  var _round = function _round2(value) {
    return Math.round(value * 1e5) / 1e5 || 0;
  };
  var _roundPrecise = function _roundPrecise2(value) {
    return Math.round(value * 1e7) / 1e7 || 0;
  };
  var _parseRelative = function _parseRelative2(start, value) {
    var operator = value.charAt(0), end = parseFloat(value.substr(2));
    start = parseFloat(start);
    return operator === "+" ? start + end : operator === "-" ? start - end : operator === "*" ? start * end : start / end;
  };
  var _arrayContainsAny = function _arrayContainsAny2(toSearch, toFind) {
    var l = toFind.length, i = 0;
    for (; toSearch.indexOf(toFind[i]) < 0 && ++i < l; ) {
    }
    return i < l;
  };
  var _lazyRender = function _lazyRender2() {
    var l = _lazyTweens.length, a = _lazyTweens.slice(0), i, tween;
    _lazyLookup = {};
    _lazyTweens.length = 0;
    for (i = 0; i < l; i++) {
      tween = a[i];
      tween && tween._lazy && (tween.render(tween._lazy[0], tween._lazy[1], true)._lazy = 0);
    }
  };
  var _isRevertWorthy = function _isRevertWorthy2(animation) {
    return !!(animation._initted || animation._startAt || animation.add);
  };
  var _lazySafeRender = function _lazySafeRender2(animation, time, suppressEvents, force) {
    _lazyTweens.length && !_reverting && _lazyRender();
    animation.render(time, suppressEvents, force || !!(_reverting && time < 0 && _isRevertWorthy(animation)));
    _lazyTweens.length && !_reverting && _lazyRender();
  };
  var _numericIfPossible = function _numericIfPossible2(value) {
    var n = parseFloat(value);
    return (n || n === 0) && (value + "").match(_delimitedValueExp).length < 2 ? n : _isString(value) ? value.trim() : value;
  };
  var _passThrough = function _passThrough2(p) {
    return p;
  };
  var _setDefaults = function _setDefaults2(obj, defaults2) {
    for (var p in defaults2) {
      p in obj || (obj[p] = defaults2[p]);
    }
    return obj;
  };
  var _setKeyframeDefaults = function _setKeyframeDefaults2(excludeDuration) {
    return function(obj, defaults2) {
      for (var p in defaults2) {
        p in obj || p === "duration" && excludeDuration || p === "ease" || (obj[p] = defaults2[p]);
      }
    };
  };
  var _merge = function _merge2(base, toMerge) {
    for (var p in toMerge) {
      base[p] = toMerge[p];
    }
    return base;
  };
  var _mergeDeep = function _mergeDeep2(base, toMerge) {
    for (var p in toMerge) {
      p !== "__proto__" && p !== "constructor" && p !== "prototype" && (base[p] = _isObject(toMerge[p]) ? _mergeDeep2(base[p] || (base[p] = {}), toMerge[p]) : toMerge[p]);
    }
    return base;
  };
  var _copyExcluding = function _copyExcluding2(obj, excluding) {
    var copy = {}, p;
    for (p in obj) {
      p in excluding || (copy[p] = obj[p]);
    }
    return copy;
  };
  var _inheritDefaults = function _inheritDefaults2(vars) {
    var parent = vars.parent || _globalTimeline, func = vars.keyframes ? _setKeyframeDefaults(_isArray(vars.keyframes)) : _setDefaults;
    if (_isNotFalse(vars.inherit)) {
      while (parent) {
        func(vars, parent.vars.defaults);
        parent = parent.parent || parent._dp;
      }
    }
    return vars;
  };
  var _arraysMatch = function _arraysMatch2(a1, a2) {
    var i = a1.length, match = i === a2.length;
    while (match && i-- && a1[i] === a2[i]) {
    }
    return i < 0;
  };
  var _addLinkedListItem = function _addLinkedListItem2(parent, child, firstProp, lastProp, sortBy) {
    if (firstProp === void 0) {
      firstProp = "_first";
    }
    if (lastProp === void 0) {
      lastProp = "_last";
    }
    var prev = parent[lastProp], t;
    if (sortBy) {
      t = child[sortBy];
      while (prev && prev[sortBy] > t) {
        prev = prev._prev;
      }
    }
    if (prev) {
      child._next = prev._next;
      prev._next = child;
    } else {
      child._next = parent[firstProp];
      parent[firstProp] = child;
    }
    if (child._next) {
      child._next._prev = child;
    } else {
      parent[lastProp] = child;
    }
    child._prev = prev;
    child.parent = child._dp = parent;
    return child;
  };
  var _removeLinkedListItem = function _removeLinkedListItem2(parent, child, firstProp, lastProp) {
    if (firstProp === void 0) {
      firstProp = "_first";
    }
    if (lastProp === void 0) {
      lastProp = "_last";
    }
    var prev = child._prev, next = child._next;
    if (prev) {
      prev._next = next;
    } else if (parent[firstProp] === child) {
      parent[firstProp] = next;
    }
    if (next) {
      next._prev = prev;
    } else if (parent[lastProp] === child) {
      parent[lastProp] = prev;
    }
    child._next = child._prev = child.parent = null;
  };
  var _removeFromParent = function _removeFromParent2(child, onlyIfParentHasAutoRemove) {
    child.parent && (!onlyIfParentHasAutoRemove || child.parent.autoRemoveChildren) && child.parent.remove && child.parent.remove(child);
    child._act = 0;
  };
  var _uncache = function _uncache2(animation, child) {
    if (animation && (!child || child._end > animation._dur || child._start < 0)) {
      var a = animation;
      while (a) {
        a._dirty = 1;
        a = a.parent;
      }
    }
    return animation;
  };
  var _recacheAncestors = function _recacheAncestors2(animation) {
    var parent = animation.parent;
    while (parent && parent.parent) {
      parent._dirty = 1;
      parent.totalDuration();
      parent = parent.parent;
    }
    return animation;
  };
  var _rewindStartAt = function _rewindStartAt2(tween, totalTime, suppressEvents, force) {
    return tween._startAt && (_reverting ? tween._startAt.revert(_revertConfigNoKill) : tween.vars.immediateRender && !tween.vars.autoRevert || tween._startAt.render(totalTime, true, force));
  };
  var _hasNoPausedAncestors = function _hasNoPausedAncestors2(animation) {
    return !animation || animation._ts && _hasNoPausedAncestors2(animation.parent);
  };
  var _elapsedCycleDuration = function _elapsedCycleDuration2(animation) {
    return animation._repeat ? _animationCycle(animation._tTime, animation = animation.duration() + animation._rDelay) * animation : 0;
  };
  var _animationCycle = function _animationCycle2(tTime, cycleDuration) {
    var whole = Math.floor(tTime = _roundPrecise(tTime / cycleDuration));
    return tTime && whole === tTime ? whole - 1 : whole;
  };
  var _parentToChildTotalTime = function _parentToChildTotalTime2(parentTime, child) {
    return (parentTime - child._start) * child._ts + (child._ts >= 0 ? 0 : child._dirty ? child.totalDuration() : child._tDur);
  };
  var _setEnd = function _setEnd2(animation) {
    return animation._end = _roundPrecise(animation._start + (animation._tDur / Math.abs(animation._ts || animation._rts || _tinyNum) || 0));
  };
  var _alignPlayhead = function _alignPlayhead2(animation, totalTime) {
    var parent = animation._dp;
    if (parent && parent.smoothChildTiming && animation._ts) {
      animation._start = _roundPrecise(parent._time - (animation._ts > 0 ? totalTime / animation._ts : ((animation._dirty ? animation.totalDuration() : animation._tDur) - totalTime) / -animation._ts));
      _setEnd(animation);
      parent._dirty || _uncache(parent, animation);
    }
    return animation;
  };
  var _postAddChecks = function _postAddChecks2(timeline2, child) {
    var t;
    if (child._time || !child._dur && child._initted || child._start < timeline2._time && (child._dur || !child.add)) {
      t = _parentToChildTotalTime(timeline2.rawTime(), child);
      if (!child._dur || _clamp(0, child.totalDuration(), t) - child._tTime > _tinyNum) {
        child.render(t, true);
      }
    }
    if (_uncache(timeline2, child)._dp && timeline2._initted && timeline2._time >= timeline2._dur && timeline2._ts) {
      if (timeline2._dur < timeline2.duration()) {
        t = timeline2;
        while (t._dp) {
          t.rawTime() >= 0 && t.totalTime(t._tTime);
          t = t._dp;
        }
      }
      timeline2._zTime = -_tinyNum;
    }
  };
  var _addToTimeline = function _addToTimeline2(timeline2, child, position, skipChecks) {
    child.parent && _removeFromParent(child);
    child._start = _roundPrecise((_isNumber(position) ? position : !position && _isFromOrFromStart(child) && (!timeline2._last || timeline2._last._start >= timeline2._time) ? timeline2._last ? timeline2._last._start : timeline2._time : position || timeline2 !== _globalTimeline ? _parsePosition(timeline2, position, child) : timeline2._time) + child._delay);
    child._end = _roundPrecise(child._start + (child.totalDuration() / Math.abs(child.timeScale()) || 0));
    _addLinkedListItem(timeline2, child, "_first", "_last", timeline2._sort ? "_start" : 0);
    _isFromOrFromStart(child) || (timeline2._recent = child);
    skipChecks || _postAddChecks(timeline2, child);
    timeline2._ts < 0 && _alignPlayhead(timeline2, timeline2._tTime);
    return timeline2;
  };
  var _scrollTrigger = function _scrollTrigger2(animation, trigger) {
    return (_globals.ScrollTrigger || _missingPlugin("scrollTrigger", trigger)) && _globals.ScrollTrigger.create(trigger, animation);
  };
  var _attemptInitTween = function _attemptInitTween2(tween, time, force, suppressEvents, tTime) {
    _initTween(tween, time, tTime);
    if (!tween._initted) {
      return 1;
    }
    if (!force && tween._pt && !_reverting && (tween._dur && tween.vars.lazy !== false || !tween._dur && tween.vars.lazy) && _lastRenderedFrame !== _ticker.frame) {
      _lazyTweens.push(tween);
      tween._lazy = [tTime, suppressEvents];
      return 1;
    }
  };
  var _parentPlayheadIsBeforeStart = function _parentPlayheadIsBeforeStart2(_ref) {
    var parent = _ref.parent;
    return parent && parent._ts && parent._initted && !parent._lock && (parent.rawTime() < 0 || _parentPlayheadIsBeforeStart2(parent));
  };
  var _isFromOrFromStart = function _isFromOrFromStart2(_ref2) {
    var data = _ref2.data;
    return data === "isFromStart" || data === "isStart";
  };
  var _renderZeroDurationTween = function _renderZeroDurationTween2(tween, totalTime, suppressEvents, force) {
    var prevRatio = tween.ratio, ratio = totalTime < 0 || !totalTime && (!tween._start && _parentPlayheadIsBeforeStart(tween) && !(!tween._initted && _isFromOrFromStart(tween)) || (tween._ts < 0 || tween._dp._ts < 0) && !_isFromOrFromStart(tween)) ? 0 : 1, repeatDelay = tween._rDelay, tTime = 0, pt, iteration, prevIteration;
    if (repeatDelay && tween._repeat) {
      tTime = _clamp(0, tween._tDur, totalTime);
      iteration = _animationCycle(tTime, repeatDelay);
      tween._yoyo && iteration & 1 && (ratio = 1 - ratio);
      if (iteration !== _animationCycle(tween._tTime, repeatDelay)) {
        prevRatio = 1 - ratio;
        tween.vars.repeatRefresh && tween._initted && tween.invalidate();
      }
    }
    if (ratio !== prevRatio || _reverting || force || tween._zTime === _tinyNum || !totalTime && tween._zTime) {
      if (!tween._initted && _attemptInitTween(tween, totalTime, force, suppressEvents, tTime)) {
        return;
      }
      prevIteration = tween._zTime;
      tween._zTime = totalTime || (suppressEvents ? _tinyNum : 0);
      suppressEvents || (suppressEvents = totalTime && !prevIteration);
      tween.ratio = ratio;
      tween._from && (ratio = 1 - ratio);
      tween._time = 0;
      tween._tTime = tTime;
      pt = tween._pt;
      while (pt) {
        pt.r(ratio, pt.d);
        pt = pt._next;
      }
      totalTime < 0 && _rewindStartAt(tween, totalTime, suppressEvents, true);
      tween._onUpdate && !suppressEvents && _callback(tween, "onUpdate");
      tTime && tween._repeat && !suppressEvents && tween.parent && _callback(tween, "onRepeat");
      if ((totalTime >= tween._tDur || totalTime < 0) && tween.ratio === ratio) {
        ratio && _removeFromParent(tween, 1);
        if (!suppressEvents && !_reverting) {
          _callback(tween, ratio ? "onComplete" : "onReverseComplete", true);
          tween._prom && tween._prom();
        }
      }
    } else if (!tween._zTime) {
      tween._zTime = totalTime;
    }
  };
  var _findNextPauseTween = function _findNextPauseTween2(animation, prevTime, time) {
    var child;
    if (time > prevTime) {
      child = animation._first;
      while (child && child._start <= time) {
        if (child.data === "isPause" && child._start > prevTime) {
          return child;
        }
        child = child._next;
      }
    } else {
      child = animation._last;
      while (child && child._start >= time) {
        if (child.data === "isPause" && child._start < prevTime) {
          return child;
        }
        child = child._prev;
      }
    }
  };
  var _setDuration = function _setDuration2(animation, duration, skipUncache, leavePlayhead) {
    var repeat = animation._repeat, dur = _roundPrecise(duration) || 0, totalProgress = animation._tTime / animation._tDur;
    totalProgress && !leavePlayhead && (animation._time *= dur / animation._dur);
    animation._dur = dur;
    animation._tDur = !repeat ? dur : repeat < 0 ? 1e10 : _roundPrecise(dur * (repeat + 1) + animation._rDelay * repeat);
    totalProgress > 0 && !leavePlayhead && _alignPlayhead(animation, animation._tTime = animation._tDur * totalProgress);
    animation.parent && _setEnd(animation);
    skipUncache || _uncache(animation.parent, animation);
    return animation;
  };
  var _onUpdateTotalDuration = function _onUpdateTotalDuration2(animation) {
    return animation instanceof Timeline ? _uncache(animation) : _setDuration(animation, animation._dur);
  };
  var _zeroPosition = {
    _start: 0,
    endTime: _emptyFunc,
    totalDuration: _emptyFunc
  };
  var _parsePosition = function _parsePosition2(animation, position, percentAnimation) {
    var labels = animation.labels, recent = animation._recent || _zeroPosition, clippedDuration = animation.duration() >= _bigNum ? recent.endTime(false) : animation._dur, i, offset, isPercent;
    if (_isString(position) && (isNaN(position) || position in labels)) {
      offset = position.charAt(0);
      isPercent = position.substr(-1) === "%";
      i = position.indexOf("=");
      if (offset === "<" || offset === ">") {
        i >= 0 && (position = position.replace(/=/, ""));
        return (offset === "<" ? recent._start : recent.endTime(recent._repeat >= 0)) + (parseFloat(position.substr(1)) || 0) * (isPercent ? (i < 0 ? recent : percentAnimation).totalDuration() / 100 : 1);
      }
      if (i < 0) {
        position in labels || (labels[position] = clippedDuration);
        return labels[position];
      }
      offset = parseFloat(position.charAt(i - 1) + position.substr(i + 1));
      if (isPercent && percentAnimation) {
        offset = offset / 100 * (_isArray(percentAnimation) ? percentAnimation[0] : percentAnimation).totalDuration();
      }
      return i > 1 ? _parsePosition2(animation, position.substr(0, i - 1), percentAnimation) + offset : clippedDuration + offset;
    }
    return position == null ? clippedDuration : +position;
  };
  var _createTweenType = function _createTweenType2(type, params, timeline2) {
    var isLegacy = _isNumber(params[1]), varsIndex = (isLegacy ? 2 : 1) + (type < 2 ? 0 : 1), vars = params[varsIndex], irVars, parent;
    isLegacy && (vars.duration = params[1]);
    vars.parent = timeline2;
    if (type) {
      irVars = vars;
      parent = timeline2;
      while (parent && !("immediateRender" in irVars)) {
        irVars = parent.vars.defaults || {};
        parent = _isNotFalse(parent.vars.inherit) && parent.parent;
      }
      vars.immediateRender = _isNotFalse(irVars.immediateRender);
      type < 2 ? vars.runBackwards = 1 : vars.startAt = params[varsIndex - 1];
    }
    return new Tween(params[0], vars, params[varsIndex + 1]);
  };
  var _conditionalReturn = function _conditionalReturn2(value, func) {
    return value || value === 0 ? func(value) : func;
  };
  var _clamp = function _clamp2(min, max, value) {
    return value < min ? min : value > max ? max : value;
  };
  var getUnit = function getUnit2(value, v) {
    return !_isString(value) || !(v = _unitExp.exec(value)) ? "" : v[1];
  };
  var clamp = function clamp2(min, max, value) {
    return _conditionalReturn(value, function(v) {
      return _clamp(min, max, v);
    });
  };
  var _slice = [].slice;
  var _isArrayLike = function _isArrayLike2(value, nonEmpty) {
    return value && _isObject(value) && "length" in value && (!nonEmpty && !value.length || value.length - 1 in value && _isObject(value[0])) && !value.nodeType && value !== _win;
  };
  var _flatten = function _flatten2(ar, leaveStrings, accumulator) {
    if (accumulator === void 0) {
      accumulator = [];
    }
    return ar.forEach(function(value) {
      var _accumulator;
      return _isString(value) && !leaveStrings || _isArrayLike(value, 1) ? (_accumulator = accumulator).push.apply(_accumulator, toArray(value)) : accumulator.push(value);
    }) || accumulator;
  };
  var toArray = function toArray2(value, scope, leaveStrings) {
    return _context && !scope && _context.selector ? _context.selector(value) : _isString(value) && !leaveStrings && (_coreInitted || !_wake()) ? _slice.call((scope || _doc).querySelectorAll(value), 0) : _isArray(value) ? _flatten(value, leaveStrings) : _isArrayLike(value) ? _slice.call(value, 0) : value ? [value] : [];
  };
  var selector = function selector2(value) {
    value = toArray(value)[0] || _warn("Invalid scope") || {};
    return function(v) {
      var el = value.current || value.nativeElement || value;
      return toArray(v, el.querySelectorAll ? el : el === value ? _warn("Invalid scope") || _doc.createElement("div") : value);
    };
  };
  var shuffle = function shuffle2(a) {
    return a.sort(function() {
      return 0.5 - Math.random();
    });
  };
  var distribute = function distribute2(v) {
    if (_isFunction(v)) {
      return v;
    }
    var vars = _isObject(v) ? v : {
      each: v
    }, ease = _parseEase(vars.ease), from = vars.from || 0, base = parseFloat(vars.base) || 0, cache = {}, isDecimal = from > 0 && from < 1, ratios = isNaN(from) || isDecimal, axis = vars.axis, ratioX = from, ratioY = from;
    if (_isString(from)) {
      ratioX = ratioY = {
        center: 0.5,
        edges: 0.5,
        end: 1
      }[from] || 0;
    } else if (!isDecimal && ratios) {
      ratioX = from[0];
      ratioY = from[1];
    }
    return function(i, target, a) {
      var l = (a || vars).length, distances = cache[l], originX, originY, x, y, d, j, max, min, wrapAt;
      if (!distances) {
        wrapAt = vars.grid === "auto" ? 0 : (vars.grid || [1, _bigNum])[1];
        if (!wrapAt) {
          max = -_bigNum;
          while (max < (max = a[wrapAt++].getBoundingClientRect().left) && wrapAt < l) {
          }
          wrapAt < l && wrapAt--;
        }
        distances = cache[l] = [];
        originX = ratios ? Math.min(wrapAt, l) * ratioX - 0.5 : from % wrapAt;
        originY = wrapAt === _bigNum ? 0 : ratios ? l * ratioY / wrapAt - 0.5 : from / wrapAt | 0;
        max = 0;
        min = _bigNum;
        for (j = 0; j < l; j++) {
          x = j % wrapAt - originX;
          y = originY - (j / wrapAt | 0);
          distances[j] = d = !axis ? _sqrt(x * x + y * y) : Math.abs(axis === "y" ? y : x);
          d > max && (max = d);
          d < min && (min = d);
        }
        from === "random" && shuffle(distances);
        distances.max = max - min;
        distances.min = min;
        distances.v = l = (parseFloat(vars.amount) || parseFloat(vars.each) * (wrapAt > l ? l - 1 : !axis ? Math.max(wrapAt, l / wrapAt) : axis === "y" ? l / wrapAt : wrapAt) || 0) * (from === "edges" ? -1 : 1);
        distances.b = l < 0 ? base - l : base;
        distances.u = getUnit(vars.amount || vars.each) || 0;
        ease = ease && l < 0 ? _invertEase(ease) : ease;
      }
      l = (distances[i] - distances.min) / distances.max || 0;
      return _roundPrecise(distances.b + (ease ? ease(l) : l) * distances.v) + distances.u;
    };
  };
  var _roundModifier = function _roundModifier2(v) {
    var p = Math.pow(10, ((v + "").split(".")[1] || "").length);
    return function(raw) {
      var n = _roundPrecise(Math.round(parseFloat(raw) / v) * v * p);
      return (n - n % 1) / p + (_isNumber(raw) ? 0 : getUnit(raw));
    };
  };
  var snap = function snap2(snapTo, value) {
    var isArray = _isArray(snapTo), radius, is2D;
    if (!isArray && _isObject(snapTo)) {
      radius = isArray = snapTo.radius || _bigNum;
      if (snapTo.values) {
        snapTo = toArray(snapTo.values);
        if (is2D = !_isNumber(snapTo[0])) {
          radius *= radius;
        }
      } else {
        snapTo = _roundModifier(snapTo.increment);
      }
    }
    return _conditionalReturn(value, !isArray ? _roundModifier(snapTo) : _isFunction(snapTo) ? function(raw) {
      is2D = snapTo(raw);
      return Math.abs(is2D - raw) <= radius ? is2D : raw;
    } : function(raw) {
      var x = parseFloat(is2D ? raw.x : raw), y = parseFloat(is2D ? raw.y : 0), min = _bigNum, closest = 0, i = snapTo.length, dx, dy;
      while (i--) {
        if (is2D) {
          dx = snapTo[i].x - x;
          dy = snapTo[i].y - y;
          dx = dx * dx + dy * dy;
        } else {
          dx = Math.abs(snapTo[i] - x);
        }
        if (dx < min) {
          min = dx;
          closest = i;
        }
      }
      closest = !radius || min <= radius ? snapTo[closest] : raw;
      return is2D || closest === raw || _isNumber(raw) ? closest : closest + getUnit(raw);
    });
  };
  var random = function random2(min, max, roundingIncrement, returnFunction) {
    return _conditionalReturn(_isArray(min) ? !max : roundingIncrement === true ? !!(roundingIncrement = 0) : !returnFunction, function() {
      return _isArray(min) ? min[~~(Math.random() * min.length)] : (roundingIncrement = roundingIncrement || 1e-5) && (returnFunction = roundingIncrement < 1 ? Math.pow(10, (roundingIncrement + "").length - 2) : 1) && Math.floor(Math.round((min - roundingIncrement / 2 + Math.random() * (max - min + roundingIncrement * 0.99)) / roundingIncrement) * roundingIncrement * returnFunction) / returnFunction;
    });
  };
  var pipe = function pipe2() {
    for (var _len = arguments.length, functions = new Array(_len), _key = 0; _key < _len; _key++) {
      functions[_key] = arguments[_key];
    }
    return function(value) {
      return functions.reduce(function(v, f) {
        return f(v);
      }, value);
    };
  };
  var unitize = function unitize2(func, unit) {
    return function(value) {
      return func(parseFloat(value)) + (unit || getUnit(value));
    };
  };
  var normalize = function normalize2(min, max, value) {
    return mapRange(min, max, 0, 1, value);
  };
  var _wrapArray = function _wrapArray2(a, wrapper, value) {
    return _conditionalReturn(value, function(index) {
      return a[~~wrapper(index)];
    });
  };
  var wrap = function wrap2(min, max, value) {
    var range = max - min;
    return _isArray(min) ? _wrapArray(min, wrap2(0, min.length), max) : _conditionalReturn(value, function(value2) {
      return (range + (value2 - min) % range) % range + min;
    });
  };
  var wrapYoyo = function wrapYoyo2(min, max, value) {
    var range = max - min, total = range * 2;
    return _isArray(min) ? _wrapArray(min, wrapYoyo2(0, min.length - 1), max) : _conditionalReturn(value, function(value2) {
      value2 = (total + (value2 - min) % total) % total || 0;
      return min + (value2 > range ? total - value2 : value2);
    });
  };
  var _replaceRandom = function _replaceRandom2(s) {
    return s.replace(_randomExp, function(match) {
      var arIndex = match.indexOf("[") + 1, values = match.substring(arIndex || 7, arIndex ? match.indexOf("]") : match.length - 1).split(_commaDelimExp);
      return random(arIndex ? values : +values[0], arIndex ? 0 : +values[1], +values[2] || 1e-5);
    });
  };
  var mapRange = function mapRange2(inMin, inMax, outMin, outMax, value) {
    var inRange = inMax - inMin, outRange = outMax - outMin;
    return _conditionalReturn(value, function(value2) {
      return outMin + ((value2 - inMin) / inRange * outRange || 0);
    });
  };
  var interpolate = function interpolate2(start, end, progress, mutate) {
    var func = isNaN(start + end) ? 0 : function(p2) {
      return (1 - p2) * start + p2 * end;
    };
    if (!func) {
      var isString = _isString(start), master = {}, p, i, interpolators, l, il;
      progress === true && (mutate = 1) && (progress = null);
      if (isString) {
        start = {
          p: start
        };
        end = {
          p: end
        };
      } else if (_isArray(start) && !_isArray(end)) {
        interpolators = [];
        l = start.length;
        il = l - 2;
        for (i = 1; i < l; i++) {
          interpolators.push(interpolate2(start[i - 1], start[i]));
        }
        l--;
        func = function func2(p2) {
          p2 *= l;
          var i2 = Math.min(il, ~~p2);
          return interpolators[i2](p2 - i2);
        };
        progress = end;
      } else if (!mutate) {
        start = _merge(_isArray(start) ? [] : {}, start);
      }
      if (!interpolators) {
        for (p in end) {
          _addPropTween.call(master, start, p, "get", end[p]);
        }
        func = function func2(p2) {
          return _renderPropTweens(p2, master) || (isString ? start.p : start);
        };
      }
    }
    return _conditionalReturn(progress, func);
  };
  var _getLabelInDirection = function _getLabelInDirection2(timeline2, fromTime, backward) {
    var labels = timeline2.labels, min = _bigNum, p, distance, label;
    for (p in labels) {
      distance = labels[p] - fromTime;
      if (distance < 0 === !!backward && distance && min > (distance = Math.abs(distance))) {
        label = p;
        min = distance;
      }
    }
    return label;
  };
  var _callback = function _callback2(animation, type, executeLazyFirst) {
    var v = animation.vars, callback = v[type], prevContext = _context, context3 = animation._ctx, params, scope, result;
    if (!callback) {
      return;
    }
    params = v[type + "Params"];
    scope = v.callbackScope || animation;
    executeLazyFirst && _lazyTweens.length && _lazyRender();
    context3 && (_context = context3);
    result = params ? callback.apply(scope, params) : callback.call(scope);
    _context = prevContext;
    return result;
  };
  var _interrupt = function _interrupt2(animation) {
    _removeFromParent(animation);
    animation.scrollTrigger && animation.scrollTrigger.kill(!!_reverting);
    animation.progress() < 1 && _callback(animation, "onInterrupt");
    return animation;
  };
  var _quickTween;
  var _registerPluginQueue = [];
  var _createPlugin = function _createPlugin2(config3) {
    if (!config3) return;
    config3 = !config3.name && config3["default"] || config3;
    if (_windowExists() || config3.headless) {
      var name = config3.name, isFunc = _isFunction(config3), Plugin = name && !isFunc && config3.init ? function() {
        this._props = [];
      } : config3, instanceDefaults = {
        init: _emptyFunc,
        render: _renderPropTweens,
        add: _addPropTween,
        kill: _killPropTweensOf,
        modifier: _addPluginModifier,
        rawVars: 0
      }, statics = {
        targetTest: 0,
        get: 0,
        getSetter: _getSetter,
        aliases: {},
        register: 0
      };
      _wake();
      if (config3 !== Plugin) {
        if (_plugins[name]) {
          return;
        }
        _setDefaults(Plugin, _setDefaults(_copyExcluding(config3, instanceDefaults), statics));
        _merge(Plugin.prototype, _merge(instanceDefaults, _copyExcluding(config3, statics)));
        _plugins[Plugin.prop = name] = Plugin;
        if (config3.targetTest) {
          _harnessPlugins.push(Plugin);
          _reservedProps[name] = 1;
        }
        name = (name === "css" ? "CSS" : name.charAt(0).toUpperCase() + name.substr(1)) + "Plugin";
      }
      _addGlobal(name, Plugin);
      config3.register && config3.register(gsap, Plugin, PropTween);
    } else {
      _registerPluginQueue.push(config3);
    }
  };
  var _255 = 255;
  var _colorLookup = {
    aqua: [0, _255, _255],
    lime: [0, _255, 0],
    silver: [192, 192, 192],
    black: [0, 0, 0],
    maroon: [128, 0, 0],
    teal: [0, 128, 128],
    blue: [0, 0, _255],
    navy: [0, 0, 128],
    white: [_255, _255, _255],
    olive: [128, 128, 0],
    yellow: [_255, _255, 0],
    orange: [_255, 165, 0],
    gray: [128, 128, 128],
    purple: [128, 0, 128],
    green: [0, 128, 0],
    red: [_255, 0, 0],
    pink: [_255, 192, 203],
    cyan: [0, _255, _255],
    transparent: [_255, _255, _255, 0]
  };
  var _hue = function _hue2(h, m1, m2) {
    h += h < 0 ? 1 : h > 1 ? -1 : 0;
    return (h * 6 < 1 ? m1 + (m2 - m1) * h * 6 : h < 0.5 ? m2 : h * 3 < 2 ? m1 + (m2 - m1) * (2 / 3 - h) * 6 : m1) * _255 + 0.5 | 0;
  };
  var splitColor = function splitColor2(v, toHSL, forceAlpha) {
    var a = !v ? _colorLookup.black : _isNumber(v) ? [v >> 16, v >> 8 & _255, v & _255] : 0, r, g, b, h, s, l, max, min, d, wasHSL;
    if (!a) {
      if (v.substr(-1) === ",") {
        v = v.substr(0, v.length - 1);
      }
      if (_colorLookup[v]) {
        a = _colorLookup[v];
      } else if (v.charAt(0) === "#") {
        if (v.length < 6) {
          r = v.charAt(1);
          g = v.charAt(2);
          b = v.charAt(3);
          v = "#" + r + r + g + g + b + b + (v.length === 5 ? v.charAt(4) + v.charAt(4) : "");
        }
        if (v.length === 9) {
          a = parseInt(v.substr(1, 6), 16);
          return [a >> 16, a >> 8 & _255, a & _255, parseInt(v.substr(7), 16) / 255];
        }
        v = parseInt(v.substr(1), 16);
        a = [v >> 16, v >> 8 & _255, v & _255];
      } else if (v.substr(0, 3) === "hsl") {
        a = wasHSL = v.match(_strictNumExp);
        if (!toHSL) {
          h = +a[0] % 360 / 360;
          s = +a[1] / 100;
          l = +a[2] / 100;
          g = l <= 0.5 ? l * (s + 1) : l + s - l * s;
          r = l * 2 - g;
          a.length > 3 && (a[3] *= 1);
          a[0] = _hue(h + 1 / 3, r, g);
          a[1] = _hue(h, r, g);
          a[2] = _hue(h - 1 / 3, r, g);
        } else if (~v.indexOf("=")) {
          a = v.match(_numExp);
          forceAlpha && a.length < 4 && (a[3] = 1);
          return a;
        }
      } else {
        a = v.match(_strictNumExp) || _colorLookup.transparent;
      }
      a = a.map(Number);
    }
    if (toHSL && !wasHSL) {
      r = a[0] / _255;
      g = a[1] / _255;
      b = a[2] / _255;
      max = Math.max(r, g, b);
      min = Math.min(r, g, b);
      l = (max + min) / 2;
      if (max === min) {
        h = s = 0;
      } else {
        d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
        h *= 60;
      }
      a[0] = ~~(h + 0.5);
      a[1] = ~~(s * 100 + 0.5);
      a[2] = ~~(l * 100 + 0.5);
    }
    forceAlpha && a.length < 4 && (a[3] = 1);
    return a;
  };
  var _colorOrderData = function _colorOrderData2(v) {
    var values = [], c = [], i = -1;
    v.split(_colorExp).forEach(function(v2) {
      var a = v2.match(_numWithUnitExp) || [];
      values.push.apply(values, a);
      c.push(i += a.length + 1);
    });
    values.c = c;
    return values;
  };
  var _formatColors = function _formatColors2(s, toHSL, orderMatchData) {
    var result = "", colors = (s + result).match(_colorExp), type = toHSL ? "hsla(" : "rgba(", i = 0, c, shell, d, l;
    if (!colors) {
      return s;
    }
    colors = colors.map(function(color) {
      return (color = splitColor(color, toHSL, 1)) && type + (toHSL ? color[0] + "," + color[1] + "%," + color[2] + "%," + color[3] : color.join(",")) + ")";
    });
    if (orderMatchData) {
      d = _colorOrderData(s);
      c = orderMatchData.c;
      if (c.join(result) !== d.c.join(result)) {
        shell = s.replace(_colorExp, "1").split(_numWithUnitExp);
        l = shell.length - 1;
        for (; i < l; i++) {
          result += shell[i] + (~c.indexOf(i) ? colors.shift() || type + "0,0,0,0)" : (d.length ? d : colors.length ? colors : orderMatchData).shift());
        }
      }
    }
    if (!shell) {
      shell = s.split(_colorExp);
      l = shell.length - 1;
      for (; i < l; i++) {
        result += shell[i] + colors[i];
      }
    }
    return result + shell[l];
  };
  var _colorExp = (function() {
    var s = "(?:\\b(?:(?:rgb|rgba|hsl|hsla)\\(.+?\\))|\\B#(?:[0-9a-f]{3,4}){1,2}\\b", p;
    for (p in _colorLookup) {
      s += "|" + p + "\\b";
    }
    return new RegExp(s + ")", "gi");
  })();
  var _hslExp = /hsl[a]?\(/;
  var _colorStringFilter = function _colorStringFilter2(a) {
    var combined = a.join(" "), toHSL;
    _colorExp.lastIndex = 0;
    if (_colorExp.test(combined)) {
      toHSL = _hslExp.test(combined);
      a[1] = _formatColors(a[1], toHSL);
      a[0] = _formatColors(a[0], toHSL, _colorOrderData(a[1]));
      return true;
    }
  };
  var _tickerActive;
  var _ticker = (function() {
    var _getTime = Date.now, _lagThreshold = 500, _adjustedLag = 33, _startTime = _getTime(), _lastUpdate = _startTime, _gap = 1e3 / 240, _nextTime = _gap, _listeners2 = [], _id, _req, _raf, _self, _delta, _i, _tick = function _tick2(v) {
      var elapsed = _getTime() - _lastUpdate, manual = v === true, overlap, dispatch, time, frame;
      (elapsed > _lagThreshold || elapsed < 0) && (_startTime += elapsed - _adjustedLag);
      _lastUpdate += elapsed;
      time = _lastUpdate - _startTime;
      overlap = time - _nextTime;
      if (overlap > 0 || manual) {
        frame = ++_self.frame;
        _delta = time - _self.time * 1e3;
        _self.time = time = time / 1e3;
        _nextTime += overlap + (overlap >= _gap ? 0 : _gap - overlap);
        dispatch = 1;
      }
      manual || (_id = _req(_tick2));
      if (dispatch) {
        for (_i = 0; _i < _listeners2.length; _i++) {
          _listeners2[_i](time, _delta, frame, v);
        }
      }
    };
    _self = {
      time: 0,
      frame: 0,
      tick: function tick() {
        _tick(true);
      },
      deltaRatio: function deltaRatio(fps) {
        return _delta / (1e3 / (fps || 60));
      },
      wake: function wake() {
        if (_coreReady) {
          if (!_coreInitted && _windowExists()) {
            _win = _coreInitted = window;
            _doc = _win.document || {};
            _globals.gsap = gsap;
            (_win.gsapVersions || (_win.gsapVersions = [])).push(gsap.version);
            _install(_installScope || _win.GreenSockGlobals || !_win.gsap && _win || {});
            _registerPluginQueue.forEach(_createPlugin);
          }
          _raf = typeof requestAnimationFrame !== "undefined" && requestAnimationFrame;
          _id && _self.sleep();
          _req = _raf || function(f) {
            return setTimeout(f, _nextTime - _self.time * 1e3 + 1 | 0);
          };
          _tickerActive = 1;
          _tick(2);
        }
      },
      sleep: function sleep() {
        (_raf ? cancelAnimationFrame : clearTimeout)(_id);
        _tickerActive = 0;
        _req = _emptyFunc;
      },
      lagSmoothing: function lagSmoothing(threshold, adjustedLag) {
        _lagThreshold = threshold || Infinity;
        _adjustedLag = Math.min(adjustedLag || 33, _lagThreshold);
      },
      fps: function fps(_fps) {
        _gap = 1e3 / (_fps || 240);
        _nextTime = _self.time * 1e3 + _gap;
      },
      add: function add(callback, once, prioritize) {
        var func = once ? function(t, d, f, v) {
          callback(t, d, f, v);
          _self.remove(func);
        } : callback;
        _self.remove(callback);
        _listeners2[prioritize ? "unshift" : "push"](func);
        _wake();
        return func;
      },
      remove: function remove(callback, i) {
        ~(i = _listeners2.indexOf(callback)) && _listeners2.splice(i, 1) && _i >= i && _i--;
      },
      _listeners: _listeners2
    };
    return _self;
  })();
  var _wake = function _wake2() {
    return !_tickerActive && _ticker.wake();
  };
  var _easeMap = {};
  var _customEaseExp = /^[\d.\-M][\d.\-,\s]/;
  var _quotesExp = /["']/g;
  var _parseObjectInString = function _parseObjectInString2(value) {
    var obj = {}, split = value.substr(1, value.length - 3).split(":"), key = split[0], i = 1, l = split.length, index, val, parsedVal;
    for (; i < l; i++) {
      val = split[i];
      index = i !== l - 1 ? val.lastIndexOf(",") : val.length;
      parsedVal = val.substr(0, index);
      obj[key] = isNaN(parsedVal) ? parsedVal.replace(_quotesExp, "").trim() : +parsedVal;
      key = val.substr(index + 1).trim();
    }
    return obj;
  };
  var _valueInParentheses = function _valueInParentheses2(value) {
    var open = value.indexOf("(") + 1, close = value.indexOf(")"), nested = value.indexOf("(", open);
    return value.substring(open, ~nested && nested < close ? value.indexOf(")", close + 1) : close);
  };
  var _configEaseFromString = function _configEaseFromString2(name) {
    var split = (name + "").split("("), ease = _easeMap[split[0]];
    return ease && split.length > 1 && ease.config ? ease.config.apply(null, ~name.indexOf("{") ? [_parseObjectInString(split[1])] : _valueInParentheses(name).split(",").map(_numericIfPossible)) : _easeMap._CE && _customEaseExp.test(name) ? _easeMap._CE("", name) : ease;
  };
  var _invertEase = function _invertEase2(ease) {
    return function(p) {
      return 1 - ease(1 - p);
    };
  };
  var _parseEase = function _parseEase2(ease, defaultEase) {
    return !ease ? defaultEase : (_isFunction(ease) ? ease : _easeMap[ease] || _configEaseFromString(ease)) || defaultEase;
  };
  var _insertEase = function _insertEase2(names, easeIn, easeOut, easeInOut) {
    if (easeOut === void 0) {
      easeOut = function easeOut2(p) {
        return 1 - easeIn(1 - p);
      };
    }
    if (easeInOut === void 0) {
      easeInOut = function easeInOut2(p) {
        return p < 0.5 ? easeIn(p * 2) / 2 : 1 - easeIn((1 - p) * 2) / 2;
      };
    }
    var ease = {
      easeIn,
      easeOut,
      easeInOut
    }, lowercaseName;
    _forEachName(names, function(name) {
      _easeMap[name] = _globals[name] = ease;
      _easeMap[lowercaseName = name.toLowerCase()] = easeOut;
      for (var p in ease) {
        _easeMap[lowercaseName + (p === "easeIn" ? ".in" : p === "easeOut" ? ".out" : ".inOut")] = _easeMap[name + "." + p] = ease[p];
      }
    });
    return ease;
  };
  var _easeInOutFromOut = function _easeInOutFromOut2(easeOut) {
    return function(p) {
      return p < 0.5 ? (1 - easeOut(1 - p * 2)) / 2 : 0.5 + easeOut((p - 0.5) * 2) / 2;
    };
  };
  var _configElastic = function _configElastic2(type, amplitude, period) {
    var p1 = amplitude >= 1 ? amplitude : 1, p2 = (period || (type ? 0.3 : 0.45)) / (amplitude < 1 ? amplitude : 1), p3 = p2 / _2PI * (Math.asin(1 / p1) || 0), easeOut = function easeOut2(p) {
      return p === 1 ? 1 : p1 * Math.pow(2, -10 * p) * _sin((p - p3) * p2) + 1;
    }, ease = type === "out" ? easeOut : type === "in" ? function(p) {
      return 1 - easeOut(1 - p);
    } : _easeInOutFromOut(easeOut);
    p2 = _2PI / p2;
    ease.config = function(amplitude2, period2) {
      return _configElastic2(type, amplitude2, period2);
    };
    return ease;
  };
  var _configBack = function _configBack2(type, overshoot) {
    if (overshoot === void 0) {
      overshoot = 1.70158;
    }
    var easeOut = function easeOut2(p) {
      return p ? --p * p * ((overshoot + 1) * p + overshoot) + 1 : 0;
    }, ease = type === "out" ? easeOut : type === "in" ? function(p) {
      return 1 - easeOut(1 - p);
    } : _easeInOutFromOut(easeOut);
    ease.config = function(overshoot2) {
      return _configBack2(type, overshoot2);
    };
    return ease;
  };
  _forEachName("Linear,Quad,Cubic,Quart,Quint,Strong", function(name, i) {
    var power = i < 5 ? i + 1 : i;
    _insertEase(name + ",Power" + (power - 1), i ? function(p) {
      return Math.pow(p, power);
    } : function(p) {
      return p;
    }, function(p) {
      return 1 - Math.pow(1 - p, power);
    }, function(p) {
      return p < 0.5 ? Math.pow(p * 2, power) / 2 : 1 - Math.pow((1 - p) * 2, power) / 2;
    });
  });
  _easeMap.Linear.easeNone = _easeMap.none = _easeMap.Linear.easeIn;
  _insertEase("Elastic", _configElastic("in"), _configElastic("out"), _configElastic());
  (function(n, c) {
    var n1 = 1 / c, n2 = 2 * n1, n3 = 2.5 * n1, easeOut = function easeOut2(p) {
      return p < n1 ? n * p * p : p < n2 ? n * Math.pow(p - 1.5 / c, 2) + 0.75 : p < n3 ? n * (p -= 2.25 / c) * p + 0.9375 : n * Math.pow(p - 2.625 / c, 2) + 0.984375;
    };
    _insertEase("Bounce", function(p) {
      return 1 - easeOut(1 - p);
    }, easeOut);
  })(7.5625, 2.75);
  _insertEase("Expo", function(p) {
    return Math.pow(2, 10 * (p - 1)) * p + p * p * p * p * p * p * (1 - p);
  });
  _insertEase("Circ", function(p) {
    return -(_sqrt(1 - p * p) - 1);
  });
  _insertEase("Sine", function(p) {
    return p === 1 ? 1 : -_cos(p * _HALF_PI) + 1;
  });
  _insertEase("Back", _configBack("in"), _configBack("out"), _configBack());
  _easeMap.SteppedEase = _easeMap.steps = _globals.SteppedEase = {
    config: function config(steps, immediateStart) {
      if (steps === void 0) {
        steps = 1;
      }
      var p1 = 1 / steps, p2 = steps + (immediateStart ? 0 : 1), p3 = immediateStart ? 1 : 0, max = 1 - _tinyNum;
      return function(p) {
        return ((p2 * _clamp(0, max, p) | 0) + p3) * p1;
      };
    }
  };
  _defaults.ease = _easeMap["quad.out"];
  _forEachName("onComplete,onUpdate,onStart,onRepeat,onReverseComplete,onInterrupt", function(name) {
    return _callbackNames += name + "," + name + "Params,";
  });
  var GSCache = function GSCache2(target, harness) {
    this.id = _gsID++;
    target._gsap = this;
    this.target = target;
    this.harness = harness;
    this.get = harness ? harness.get : _getProperty;
    this.set = harness ? harness.getSetter : _getSetter;
  };
  var Animation = /* @__PURE__ */ (function() {
    function Animation2(vars) {
      this.vars = vars;
      this._delay = +vars.delay || 0;
      if (this._repeat = vars.repeat === Infinity ? -2 : vars.repeat || 0) {
        this._rDelay = vars.repeatDelay || 0;
        this._yoyo = !!vars.yoyo || !!vars.yoyoEase;
      }
      this._ts = 1;
      _setDuration(this, +vars.duration, 1, 1);
      this.data = vars.data;
      if (_context) {
        this._ctx = _context;
        _context.data.push(this);
      }
      _tickerActive || _ticker.wake();
    }
    var _proto = Animation2.prototype;
    _proto.delay = function delay(value) {
      if (value || value === 0) {
        this.parent && this.parent.smoothChildTiming && this.startTime(this._start + value - this._delay);
        this._delay = value;
        return this;
      }
      return this._delay;
    };
    _proto.duration = function duration(value) {
      return arguments.length ? this.totalDuration(this._repeat > 0 ? value + (value + this._rDelay) * this._repeat : value) : this.totalDuration() && this._dur;
    };
    _proto.totalDuration = function totalDuration(value) {
      if (!arguments.length) {
        return this._tDur;
      }
      this._dirty = 0;
      return _setDuration(this, this._repeat < 0 ? value : (value - this._repeat * this._rDelay) / (this._repeat + 1));
    };
    _proto.totalTime = function totalTime(_totalTime, suppressEvents) {
      _wake();
      if (!arguments.length) {
        return this._tTime;
      }
      var parent = this._dp;
      if (parent && parent.smoothChildTiming && this._ts) {
        _alignPlayhead(this, _totalTime);
        !parent._dp || parent.parent || _postAddChecks(parent, this);
        while (parent && parent.parent) {
          if (parent.parent._time !== parent._start + (parent._ts >= 0 ? parent._tTime / parent._ts : (parent.totalDuration() - parent._tTime) / -parent._ts)) {
            parent.totalTime(parent._tTime, true);
          }
          parent = parent.parent;
        }
        if (!this.parent && this._dp.autoRemoveChildren && (this._ts > 0 && _totalTime < this._tDur || this._ts < 0 && _totalTime > 0 || !this._tDur && !_totalTime)) {
          _addToTimeline(this._dp, this, this._start - this._delay);
        }
      }
      if (this._tTime !== _totalTime || !this._dur && !suppressEvents || this._initted && Math.abs(this._zTime) === _tinyNum || !this._initted && this._dur && _totalTime || !_totalTime && !this._initted && (this.add || this._ptLookup)) {
        this._ts || (this._pTime = _totalTime);
        _lazySafeRender(this, _totalTime, suppressEvents);
      }
      return this;
    };
    _proto.time = function time(value, suppressEvents) {
      return arguments.length ? this.totalTime(Math.min(this.totalDuration(), value + _elapsedCycleDuration(this)) % (this._dur + this._rDelay) || (value ? this._dur : 0), suppressEvents) : this._time;
    };
    _proto.totalProgress = function totalProgress(value, suppressEvents) {
      return arguments.length ? this.totalTime(this.totalDuration() * value, suppressEvents) : this.totalDuration() ? Math.min(1, this._tTime / this._tDur) : this.rawTime() >= 0 && this._initted ? 1 : 0;
    };
    _proto.progress = function progress(value, suppressEvents) {
      return arguments.length ? this.totalTime(this.duration() * (this._yoyo && !(this.iteration() & 1) ? 1 - value : value) + _elapsedCycleDuration(this), suppressEvents) : this.duration() ? Math.min(1, this._time / this._dur) : this.rawTime() > 0 ? 1 : 0;
    };
    _proto.iteration = function iteration(value, suppressEvents) {
      var cycleDuration = this.duration() + this._rDelay;
      return arguments.length ? this.totalTime(this._time + (value - 1) * cycleDuration, suppressEvents) : this._repeat ? _animationCycle(this._tTime, cycleDuration) + 1 : 1;
    };
    _proto.timeScale = function timeScale(value, suppressEvents) {
      if (!arguments.length) {
        return this._rts === -_tinyNum ? 0 : this._rts;
      }
      if (this._rts === value) {
        return this;
      }
      var tTime = this.parent && this._ts ? _parentToChildTotalTime(this.parent._time, this) : this._tTime, wasReversed = this._rts < 0;
      this._rts = +value || 0;
      this._ts = this._ps || value === -_tinyNum ? 0 : this._rts;
      var tDur = this.totalDuration();
      if (wasReversed !== this._rts < 0 || tTime > 0 && tTime < tDur) this.totalTime(_clamp(-Math.abs(this._delay), tDur, tTime), suppressEvents !== false);
      _setEnd(this);
      return _recacheAncestors(this);
    };
    _proto.paused = function paused(value) {
      if (!arguments.length) {
        return this._ps;
      }
      if (this._ps !== value) {
        this._ps = value;
        if (value) {
          this._pTime = this._tTime || Math.max(-this._delay, this.rawTime());
          this._ts = this._act = 0;
        } else {
          _wake();
          this._ts = this._rts;
          var tTime = this.parent && !this.parent.smoothChildTiming ? this.rawTime() : this._tTime || this._pTime, suppress = this.progress() === 1 && Math.abs(this._zTime) !== _tinyNum, child;
          if (suppress) {
            this._tTime -= _tinyNum;
            child = this._first;
            while (child) {
              if (!child._dur && child._zTime < 0 && child._ts && child._start <= tTime + _tinyNum) {
                suppress = false;
                break;
              }
              child = child._next;
            }
          }
          this.totalTime(tTime, suppress);
        }
      }
      return this;
    };
    _proto.startTime = function startTime(value) {
      if (arguments.length) {
        this._start = _roundPrecise(value);
        var parent = this.parent || this._dp;
        parent && (parent._sort || !this.parent) && _addToTimeline(parent, this, this._start - this._delay);
        return this;
      }
      return this._start;
    };
    _proto.endTime = function endTime(includeRepeats) {
      return this._start + (_isNotFalse(includeRepeats) ? this.totalDuration() : this.duration()) / Math.abs(this._ts || 1);
    };
    _proto.rawTime = function rawTime(wrapRepeats) {
      var parent = this.parent || this._dp;
      return !parent ? this._tTime : wrapRepeats && (!this._ts || this._repeat && this._time && this.totalProgress() < 1) ? this._tTime % (this._dur + this._rDelay) : !this._ts ? this._tTime : _parentToChildTotalTime(parent.rawTime(wrapRepeats), this);
    };
    _proto.revert = function revert(config3) {
      if (config3 === void 0) {
        config3 = _revertConfig;
      }
      var prevIsReverting = _reverting;
      _reverting = config3;
      if (_isRevertWorthy(this)) {
        this.timeline && this.timeline.revert(config3);
        this.totalTime(-0.01, config3.suppressEvents);
      }
      this.data !== "nested" && config3.kill !== false && this.kill();
      _reverting = prevIsReverting;
      return this;
    };
    _proto.globalTime = function globalTime(rawTime) {
      var animation = this, time = arguments.length ? rawTime : animation.rawTime();
      while (animation) {
        time = animation._start + time / (Math.abs(animation._ts) || 1);
        animation = animation._dp;
      }
      return !this.parent && this._sat ? this._sat.globalTime(rawTime) : time;
    };
    _proto.repeat = function repeat(value) {
      if (arguments.length) {
        this._repeat = value === Infinity ? -2 : value;
        return _onUpdateTotalDuration(this);
      }
      return this._repeat === -2 ? Infinity : this._repeat;
    };
    _proto.repeatDelay = function repeatDelay(value) {
      if (arguments.length) {
        var time = this._time;
        this._rDelay = value;
        _onUpdateTotalDuration(this);
        return time ? this.time(time) : this;
      }
      return this._rDelay;
    };
    _proto.yoyo = function yoyo(value) {
      if (arguments.length) {
        this._yoyo = value;
        return this;
      }
      return this._yoyo;
    };
    _proto.seek = function seek(position, suppressEvents) {
      return this.totalTime(_parsePosition(this, position), _isNotFalse(suppressEvents));
    };
    _proto.restart = function restart(includeDelay, suppressEvents) {
      this.play().totalTime(includeDelay ? -this._delay : 0, _isNotFalse(suppressEvents));
      this._dur || (this._zTime = -_tinyNum);
      return this;
    };
    _proto.play = function play(from, suppressEvents) {
      from != null && this.seek(from, suppressEvents);
      return this.reversed(false).paused(false);
    };
    _proto.reverse = function reverse(from, suppressEvents) {
      from != null && this.seek(from || this.totalDuration(), suppressEvents);
      return this.reversed(true).paused(false);
    };
    _proto.pause = function pause(atTime, suppressEvents) {
      atTime != null && this.seek(atTime, suppressEvents);
      return this.paused(true);
    };
    _proto.resume = function resume() {
      return this.paused(false);
    };
    _proto.reversed = function reversed(value) {
      if (arguments.length) {
        !!value !== this.reversed() && this.timeScale(-this._rts || (value ? -_tinyNum : 0));
        return this;
      }
      return this._rts < 0;
    };
    _proto.invalidate = function invalidate() {
      this._initted = this._act = 0;
      this._zTime = -_tinyNum;
      return this;
    };
    _proto.isActive = function isActive() {
      var parent = this.parent || this._dp, start = this._start, rawTime;
      return !!(!parent || this._ts && this._initted && parent.isActive() && (rawTime = parent.rawTime(true)) >= start && rawTime < this.endTime(true) - _tinyNum);
    };
    _proto.eventCallback = function eventCallback(type, callback, params) {
      var vars = this.vars;
      if (arguments.length > 1) {
        if (!callback) {
          delete vars[type];
        } else {
          vars[type] = callback;
          params && (vars[type + "Params"] = params);
          type === "onUpdate" && (this._onUpdate = callback);
        }
        return this;
      }
      return vars[type];
    };
    _proto.then = function then(onFulfilled) {
      var self = this, prevProm = self._prom;
      return new Promise(function(resolve) {
        var f = _isFunction(onFulfilled) ? onFulfilled : _passThrough, _resolve = function _resolve2() {
          var _then = self.then;
          self.then = null;
          prevProm && prevProm();
          _isFunction(f) && (f = f(self)) && (f.then || f === self) && (self.then = _then);
          resolve(f);
          self.then = _then;
        };
        if (self._initted && self.totalProgress() === 1 && self._ts >= 0 || !self._tTime && self._ts < 0) {
          _resolve();
        } else {
          self._prom = _resolve;
        }
      });
    };
    _proto.kill = function kill() {
      _interrupt(this);
    };
    return Animation2;
  })();
  _setDefaults(Animation.prototype, {
    _time: 0,
    _start: 0,
    _end: 0,
    _tTime: 0,
    _tDur: 0,
    _dirty: 0,
    _repeat: 0,
    _yoyo: false,
    parent: null,
    _initted: false,
    _rDelay: 0,
    _ts: 1,
    _dp: 0,
    ratio: 0,
    _zTime: -_tinyNum,
    _prom: 0,
    _ps: false,
    _rts: 1
  });
  var Timeline = /* @__PURE__ */ (function(_Animation) {
    _inheritsLoose(Timeline2, _Animation);
    function Timeline2(vars, position) {
      var _this;
      if (vars === void 0) {
        vars = {};
      }
      _this = _Animation.call(this, vars) || this;
      _this.labels = {};
      _this.smoothChildTiming = !!vars.smoothChildTiming;
      _this.autoRemoveChildren = !!vars.autoRemoveChildren;
      _this._sort = _isNotFalse(vars.sortChildren);
      _globalTimeline && _addToTimeline(vars.parent || _globalTimeline, _assertThisInitialized(_this), position);
      vars.reversed && _this.reverse();
      vars.paused && _this.paused(true);
      vars.scrollTrigger && _scrollTrigger(_assertThisInitialized(_this), vars.scrollTrigger);
      return _this;
    }
    var _proto2 = Timeline2.prototype;
    _proto2.to = function to(targets, vars, position) {
      _createTweenType(0, arguments, this);
      return this;
    };
    _proto2.from = function from(targets, vars, position) {
      _createTweenType(1, arguments, this);
      return this;
    };
    _proto2.fromTo = function fromTo(targets, fromVars, toVars, position) {
      _createTweenType(2, arguments, this);
      return this;
    };
    _proto2.set = function set(targets, vars, position) {
      vars.duration = 0;
      vars.parent = this;
      _inheritDefaults(vars).repeatDelay || (vars.repeat = 0);
      vars.immediateRender = !!vars.immediateRender;
      new Tween(targets, vars, _parsePosition(this, position), 1);
      return this;
    };
    _proto2.call = function call(callback, params, position) {
      return _addToTimeline(this, Tween.delayedCall(0, callback, params), position);
    };
    _proto2.staggerTo = function staggerTo(targets, duration, vars, stagger, position, onCompleteAll, onCompleteAllParams) {
      vars.duration = duration;
      vars.stagger = vars.stagger || stagger;
      vars.onComplete = onCompleteAll;
      vars.onCompleteParams = onCompleteAllParams;
      vars.parent = this;
      new Tween(targets, vars, _parsePosition(this, position));
      return this;
    };
    _proto2.staggerFrom = function staggerFrom(targets, duration, vars, stagger, position, onCompleteAll, onCompleteAllParams) {
      vars.runBackwards = 1;
      _inheritDefaults(vars).immediateRender = _isNotFalse(vars.immediateRender);
      return this.staggerTo(targets, duration, vars, stagger, position, onCompleteAll, onCompleteAllParams);
    };
    _proto2.staggerFromTo = function staggerFromTo(targets, duration, fromVars, toVars, stagger, position, onCompleteAll, onCompleteAllParams) {
      toVars.startAt = fromVars;
      _inheritDefaults(toVars).immediateRender = _isNotFalse(toVars.immediateRender);
      return this.staggerTo(targets, duration, toVars, stagger, position, onCompleteAll, onCompleteAllParams);
    };
    _proto2.render = function render3(totalTime, suppressEvents, force) {
      var prevTime = this._time, tDur = this._dirty ? this.totalDuration() : this._tDur, dur = this._dur, tTime = totalTime <= 0 ? 0 : _roundPrecise(totalTime), crossingStart = this._zTime < 0 !== totalTime < 0 && (this._initted || !dur), time, child, next, iteration, cycleDuration, prevPaused, pauseTween, timeScale, prevStart, prevIteration, yoyo, isYoyo;
      this !== _globalTimeline && tTime > tDur && totalTime >= 0 && (tTime = tDur);
      if (tTime !== this._tTime || force || crossingStart) {
        if (prevTime !== this._time && dur) {
          tTime += this._time - prevTime;
          totalTime += this._time - prevTime;
        }
        time = tTime;
        prevStart = this._start;
        timeScale = this._ts;
        prevPaused = !timeScale;
        if (crossingStart) {
          dur || (prevTime = this._zTime);
          (totalTime || !suppressEvents) && (this._zTime = totalTime);
        }
        if (this._repeat) {
          yoyo = this._yoyo;
          cycleDuration = dur + this._rDelay;
          if (this._repeat < -1 && totalTime < 0) {
            return this.totalTime(cycleDuration * 100 + totalTime, suppressEvents, force);
          }
          time = _roundPrecise(tTime % cycleDuration);
          if (tTime === tDur) {
            iteration = this._repeat;
            time = dur;
          } else {
            prevIteration = _roundPrecise(tTime / cycleDuration);
            iteration = ~~prevIteration;
            if (iteration && iteration === prevIteration) {
              time = dur;
              iteration--;
            }
            time > dur && (time = dur);
          }
          prevIteration = _animationCycle(this._tTime, cycleDuration);
          !prevTime && this._tTime && prevIteration !== iteration && this._tTime - prevIteration * cycleDuration - this._dur <= 0 && (prevIteration = iteration);
          if (yoyo && iteration & 1) {
            time = dur - time;
            isYoyo = 1;
          }
          if (iteration !== prevIteration && !this._lock) {
            var rewinding = yoyo && prevIteration & 1, doesWrap = rewinding === (yoyo && iteration & 1);
            iteration < prevIteration && (rewinding = !rewinding);
            prevTime = rewinding ? 0 : tTime % dur ? dur : tTime;
            this._lock = 1;
            this.render(prevTime || (isYoyo ? 0 : _roundPrecise(iteration * cycleDuration)), suppressEvents, !dur)._lock = 0;
            this._tTime = tTime;
            !suppressEvents && this.parent && _callback(this, "onRepeat");
            if (this.vars.repeatRefresh && !isYoyo) {
              this.invalidate()._lock = 1;
              prevIteration = iteration;
            }
            if (prevTime && prevTime !== this._time || prevPaused !== !this._ts || this.vars.onRepeat && !this.parent && !this._act) {
              return this;
            }
            dur = this._dur;
            tDur = this._tDur;
            if (doesWrap) {
              this._lock = 2;
              prevTime = rewinding ? dur : -1e-4;
              this.render(prevTime, true);
              this.vars.repeatRefresh && !isYoyo && this.invalidate();
            }
            this._lock = 0;
            if (!this._ts && !prevPaused) {
              return this;
            }
          }
        }
        if (this._hasPause && !this._forcing && this._lock < 2) {
          pauseTween = _findNextPauseTween(this, _roundPrecise(prevTime), _roundPrecise(time));
          if (pauseTween) {
            tTime -= time - (time = pauseTween._start);
          }
        }
        this._tTime = tTime;
        this._time = time;
        this._act = !!timeScale;
        if (!this._initted) {
          this._onUpdate = this.vars.onUpdate;
          this._initted = 1;
          this._zTime = totalTime;
          prevTime = 0;
        }
        if (!prevTime && tTime && dur && !suppressEvents && !prevIteration) {
          _callback(this, "onStart");
          if (this._tTime !== tTime) {
            return this;
          }
        }
        if (time >= prevTime && totalTime >= 0) {
          child = this._first;
          while (child) {
            next = child._next;
            if ((child._act || time >= child._start) && child._ts && pauseTween !== child) {
              if (child.parent !== this) {
                return this.render(totalTime, suppressEvents, force);
              }
              child.render(child._ts > 0 ? (time - child._start) * child._ts : (child._dirty ? child.totalDuration() : child._tDur) + (time - child._start) * child._ts, suppressEvents, force);
              if (time !== this._time || !this._ts && !prevPaused) {
                pauseTween = 0;
                next && (tTime += this._zTime = -_tinyNum);
                break;
              }
            }
            child = next;
          }
        } else {
          child = this._last;
          var adjustedTime = totalTime < 0 ? totalTime : time;
          while (child) {
            next = child._prev;
            if ((child._act || adjustedTime <= child._end) && child._ts && pauseTween !== child) {
              if (child.parent !== this) {
                return this.render(totalTime, suppressEvents, force);
              }
              child.render(child._ts > 0 ? (adjustedTime - child._start) * child._ts : (child._dirty ? child.totalDuration() : child._tDur) + (adjustedTime - child._start) * child._ts, suppressEvents, force || _reverting && _isRevertWorthy(child));
              if (time !== this._time || !this._ts && !prevPaused) {
                pauseTween = 0;
                next && (tTime += this._zTime = adjustedTime ? -_tinyNum : _tinyNum);
                break;
              }
            }
            child = next;
          }
        }
        if (pauseTween && !suppressEvents) {
          this.pause();
          pauseTween.render(time >= prevTime ? 0 : -_tinyNum)._zTime = time >= prevTime ? 1 : -1;
          if (this._ts) {
            this._start = prevStart;
            _setEnd(this);
            return this.render(totalTime, suppressEvents, force);
          }
        }
        this._onUpdate && !suppressEvents && _callback(this, "onUpdate", true);
        if (tTime === tDur && this._tTime >= this.totalDuration() || !tTime && prevTime) {
          if (prevStart === this._start || Math.abs(timeScale) !== Math.abs(this._ts)) {
            if (!this._lock) {
              (totalTime || !dur) && (tTime === tDur && this._ts > 0 || !tTime && this._ts < 0) && _removeFromParent(this, 1);
              if (!suppressEvents && !(totalTime < 0 && !prevTime) && (tTime || prevTime || !tDur)) {
                _callback(this, tTime === tDur && totalTime >= 0 ? "onComplete" : "onReverseComplete", true);
                this._prom && !(tTime < tDur && this.timeScale() > 0) && this._prom();
              }
            }
          }
        }
      }
      return this;
    };
    _proto2.add = function add(child, position) {
      var _this2 = this;
      _isNumber(position) || (position = _parsePosition(this, position, child));
      if (!(child instanceof Animation)) {
        if (_isArray(child)) {
          child.forEach(function(obj) {
            return _this2.add(obj, position);
          });
          return this;
        }
        if (_isString(child)) {
          return this.addLabel(child, position);
        }
        if (_isFunction(child)) {
          child = Tween.delayedCall(0, child);
        } else {
          return this;
        }
      }
      return this !== child ? _addToTimeline(this, child, position) : this;
    };
    _proto2.getChildren = function getChildren(nested, tweens, timelines, ignoreBeforeTime) {
      if (nested === void 0) {
        nested = true;
      }
      if (tweens === void 0) {
        tweens = true;
      }
      if (timelines === void 0) {
        timelines = true;
      }
      if (ignoreBeforeTime === void 0) {
        ignoreBeforeTime = -_bigNum;
      }
      var a = [], child = this._first;
      while (child) {
        if (child._start >= ignoreBeforeTime) {
          if (child instanceof Tween) {
            tweens && a.push(child);
          } else {
            timelines && a.push(child);
            nested && a.push.apply(a, child.getChildren(true, tweens, timelines));
          }
        }
        child = child._next;
      }
      return a;
    };
    _proto2.getById = function getById2(id) {
      var animations = this.getChildren(1, 1, 1), i = animations.length;
      while (i--) {
        if (animations[i].vars.id === id) {
          return animations[i];
        }
      }
    };
    _proto2.remove = function remove(child) {
      if (_isString(child)) {
        return this.removeLabel(child);
      }
      if (_isFunction(child)) {
        return this.killTweensOf(child);
      }
      child.parent === this && _removeLinkedListItem(this, child);
      if (child === this._recent) {
        this._recent = this._last;
      }
      return _uncache(this);
    };
    _proto2.totalTime = function totalTime(_totalTime2, suppressEvents) {
      if (!arguments.length) {
        return this._tTime;
      }
      this._forcing = 1;
      if (!this._dp && this._ts) {
        this._start = _roundPrecise(_ticker.time - (this._ts > 0 ? _totalTime2 / this._ts : (this.totalDuration() - _totalTime2) / -this._ts));
      }
      _Animation.prototype.totalTime.call(this, _totalTime2, suppressEvents);
      this._forcing = 0;
      return this;
    };
    _proto2.addLabel = function addLabel(label, position) {
      this.labels[label] = _parsePosition(this, position);
      return this;
    };
    _proto2.removeLabel = function removeLabel(label) {
      delete this.labels[label];
      return this;
    };
    _proto2.addPause = function addPause(position, callback, params) {
      var t = Tween.delayedCall(0, callback || _emptyFunc, params);
      t.data = "isPause";
      this._hasPause = 1;
      return _addToTimeline(this, t, _parsePosition(this, position));
    };
    _proto2.removePause = function removePause(position) {
      var child = this._first;
      position = _parsePosition(this, position);
      while (child) {
        if (child._start === position && child.data === "isPause") {
          _removeFromParent(child);
        }
        child = child._next;
      }
    };
    _proto2.killTweensOf = function killTweensOf(targets, props, onlyActive) {
      var tweens = this.getTweensOf(targets, onlyActive), i = tweens.length;
      while (i--) {
        _overwritingTween !== tweens[i] && tweens[i].kill(targets, props);
      }
      return this;
    };
    _proto2.getTweensOf = function getTweensOf2(targets, onlyActive) {
      var a = [], parsedTargets = toArray(targets), child = this._first, isGlobalTime = _isNumber(onlyActive), children;
      while (child) {
        if (child instanceof Tween) {
          if (_arrayContainsAny(child._targets, parsedTargets) && (isGlobalTime ? (!_overwritingTween || child._initted && child._ts) && child.globalTime(0) <= onlyActive && child.globalTime(child.totalDuration()) > onlyActive : !onlyActive || child.isActive())) {
            a.push(child);
          }
        } else if ((children = child.getTweensOf(parsedTargets, onlyActive)).length) {
          a.push.apply(a, children);
        }
        child = child._next;
      }
      return a;
    };
    _proto2.tweenTo = function tweenTo(position, vars) {
      vars = vars || {};
      var tl = this, endTime = _parsePosition(tl, position), _vars = vars, startAt = _vars.startAt, _onStart = _vars.onStart, onStartParams = _vars.onStartParams, immediateRender = _vars.immediateRender, initted, tween = Tween.to(tl, _setDefaults({
        ease: vars.ease || "none",
        lazy: false,
        immediateRender: false,
        time: endTime,
        overwrite: "auto",
        duration: vars.duration || Math.abs((endTime - (startAt && "time" in startAt ? startAt.time : tl._time)) / tl.timeScale()) || _tinyNum,
        onStart: function onStart() {
          tl.pause();
          if (!initted) {
            var duration = vars.duration || Math.abs((endTime - (startAt && "time" in startAt ? startAt.time : tl._time)) / tl.timeScale());
            tween._dur !== duration && _setDuration(tween, duration, 0, 1).render(tween._time, true, true);
            initted = 1;
          }
          _onStart && _onStart.apply(tween, onStartParams || []);
        }
      }, vars));
      return immediateRender ? tween.render(0) : tween;
    };
    _proto2.tweenFromTo = function tweenFromTo(fromPosition, toPosition, vars) {
      return this.tweenTo(toPosition, _setDefaults({
        startAt: {
          time: _parsePosition(this, fromPosition)
        }
      }, vars));
    };
    _proto2.recent = function recent() {
      return this._recent;
    };
    _proto2.nextLabel = function nextLabel(afterTime) {
      if (afterTime === void 0) {
        afterTime = this._time;
      }
      return _getLabelInDirection(this, _parsePosition(this, afterTime));
    };
    _proto2.previousLabel = function previousLabel(beforeTime) {
      if (beforeTime === void 0) {
        beforeTime = this._time;
      }
      return _getLabelInDirection(this, _parsePosition(this, beforeTime), 1);
    };
    _proto2.currentLabel = function currentLabel(value) {
      return arguments.length ? this.seek(value, true) : this.previousLabel(this._time + _tinyNum);
    };
    _proto2.shiftChildren = function shiftChildren(amount, adjustLabels, ignoreBeforeTime) {
      if (ignoreBeforeTime === void 0) {
        ignoreBeforeTime = 0;
      }
      var child = this._first, labels = this.labels, p;
      amount = _roundPrecise(amount);
      while (child) {
        if (child._start >= ignoreBeforeTime) {
          child._start += amount;
          child._end += amount;
        }
        child = child._next;
      }
      if (adjustLabels) {
        for (p in labels) {
          if (labels[p] >= ignoreBeforeTime) {
            labels[p] += amount;
          }
        }
      }
      return _uncache(this);
    };
    _proto2.invalidate = function invalidate(soft) {
      var child = this._first;
      this._lock = 0;
      while (child) {
        child.invalidate(soft);
        child = child._next;
      }
      return _Animation.prototype.invalidate.call(this, soft);
    };
    _proto2.clear = function clear(includeLabels) {
      if (includeLabels === void 0) {
        includeLabels = true;
      }
      var child = this._first, next;
      while (child) {
        next = child._next;
        this.remove(child);
        child = next;
      }
      this._dp && (this._time = this._tTime = this._pTime = 0);
      includeLabels && (this.labels = {});
      return _uncache(this);
    };
    _proto2.totalDuration = function totalDuration(value) {
      var max = 0, self = this, child = self._last, prevStart = _bigNum, prev, start, parent;
      if (arguments.length) {
        return self.timeScale((self._repeat < 0 ? self.duration() : self.totalDuration()) / (self.reversed() ? -value : value));
      }
      if (self._dirty) {
        parent = self.parent;
        while (child) {
          prev = child._prev;
          child._dirty && child.totalDuration();
          start = child._start;
          if (start > prevStart && self._sort && child._ts && !self._lock) {
            self._lock = 1;
            _addToTimeline(self, child, start - child._delay, 1)._lock = 0;
          } else {
            prevStart = start;
          }
          if (start < 0 && child._ts) {
            max -= start;
            if (!parent && !self._dp || parent && parent.smoothChildTiming) {
              self._start += _roundPrecise(start / self._ts);
              self._time -= start;
              self._tTime -= start;
            }
            self.shiftChildren(-start, false, -Infinity);
            prevStart = 0;
          }
          child._end > max && child._ts && (max = child._end);
          child = prev;
        }
        _setDuration(self, self === _globalTimeline && self._time > max ? self._time : max, 1, 1);
        self._dirty = 0;
      }
      return self._tDur;
    };
    Timeline2.updateRoot = function updateRoot(time) {
      if (_globalTimeline._ts) {
        _lazySafeRender(_globalTimeline, _parentToChildTotalTime(time, _globalTimeline));
        _lastRenderedFrame = _ticker.frame;
      }
      if (_ticker.frame >= _nextGCFrame) {
        _nextGCFrame += _config.autoSleep || 120;
        var child = _globalTimeline._first;
        if (!child || !child._ts) {
          if (_config.autoSleep && _ticker._listeners.length < 2) {
            while (child && !child._ts) {
              child = child._next;
            }
            child || _ticker.sleep();
          }
        }
      }
    };
    return Timeline2;
  })(Animation);
  _setDefaults(Timeline.prototype, {
    _lock: 0,
    _hasPause: 0,
    _forcing: 0
  });
  var _addComplexStringPropTween = function _addComplexStringPropTween2(target, prop, start, end, setter, stringFilter, funcParam) {
    var pt = new PropTween(this._pt, target, prop, 0, 1, _renderComplexString, null, setter), index = 0, matchIndex = 0, result, startNums, color, endNum, chunk, startNum, hasRandom, a;
    pt.b = start;
    pt.e = end;
    start += "";
    end += "";
    if (hasRandom = ~end.indexOf("random(")) {
      end = _replaceRandom(end);
    }
    if (stringFilter) {
      a = [start, end];
      stringFilter(a, target, prop);
      start = a[0];
      end = a[1];
    }
    startNums = start.match(_complexStringNumExp) || [];
    while (result = _complexStringNumExp.exec(end)) {
      endNum = result[0];
      chunk = end.substring(index, result.index);
      if (color) {
        color = (color + 1) % 5;
      } else if (chunk.substr(-5) === "rgba(") {
        color = 1;
      }
      if (endNum !== startNums[matchIndex++]) {
        startNum = parseFloat(startNums[matchIndex - 1]) || 0;
        pt._pt = {
          _next: pt._pt,
          p: chunk || matchIndex === 1 ? chunk : ",",
          //note: SVG spec allows omission of comma/space when a negative sign is wedged between two numbers, like 2.5-5.3 instead of 2.5,-5.3 but when tweening, the negative value may switch to positive, so we insert the comma just in case.
          s: startNum,
          c: endNum.charAt(1) === "=" ? _parseRelative(startNum, endNum) - startNum : parseFloat(endNum) - startNum,
          m: color && color < 4 ? Math.round : 0
        };
        index = _complexStringNumExp.lastIndex;
      }
    }
    pt.c = index < end.length ? end.substring(index, end.length) : "";
    pt.fp = funcParam;
    if (_relExp.test(end) || hasRandom) {
      pt.e = 0;
    }
    this._pt = pt;
    return pt;
  };
  var _addPropTween = function _addPropTween2(target, prop, start, end, index, targets, modifier, stringFilter, funcParam, optional) {
    _isFunction(end) && (end = end(index || 0, target, targets));
    var currentValue = target[prop], parsedStart = start !== "get" ? start : !_isFunction(currentValue) ? currentValue : funcParam ? target[prop.indexOf("set") || !_isFunction(target["get" + prop.substr(3)]) ? prop : "get" + prop.substr(3)](funcParam) : target[prop](), setter = !_isFunction(currentValue) ? _setterPlain : funcParam ? _setterFuncWithParam : _setterFunc, pt;
    if (_isString(end)) {
      if (~end.indexOf("random(")) {
        end = _replaceRandom(end);
      }
      if (end.charAt(1) === "=") {
        pt = _parseRelative(parsedStart, end) + (getUnit(parsedStart) || 0);
        if (pt || pt === 0) {
          end = pt;
        }
      }
    }
    if (!optional || parsedStart !== end || _forceAllPropTweens) {
      if (!isNaN(parsedStart * end) && end !== "") {
        pt = new PropTween(this._pt, target, prop, +parsedStart || 0, end - (parsedStart || 0), typeof currentValue === "boolean" ? _renderBoolean : _renderPlain, 0, setter);
        funcParam && (pt.fp = funcParam);
        modifier && pt.modifier(modifier, this, target);
        return this._pt = pt;
      }
      !currentValue && !(prop in target) && _missingPlugin(prop, end);
      return _addComplexStringPropTween.call(this, target, prop, parsedStart, end, setter, stringFilter || _config.stringFilter, funcParam);
    }
  };
  var _processVars = function _processVars2(vars, index, target, targets, tween) {
    _isFunction(vars) && (vars = _parseFuncOrString(vars, tween, index, target, targets));
    if (!_isObject(vars) || vars.style && vars.nodeType || _isArray(vars) || _isTypedArray(vars)) {
      return _isString(vars) ? _parseFuncOrString(vars, tween, index, target, targets) : vars;
    }
    var copy = {}, p;
    for (p in vars) {
      copy[p] = _parseFuncOrString(vars[p], tween, index, target, targets);
    }
    return copy;
  };
  var _checkPlugin = function _checkPlugin2(property, vars, tween, index, target, targets) {
    var plugin, pt, ptLookup, i;
    if (_plugins[property] && (plugin = new _plugins[property]()).init(target, plugin.rawVars ? vars[property] : _processVars(vars[property], index, target, targets, tween), tween, index, targets) !== false) {
      tween._pt = pt = new PropTween(tween._pt, target, property, 0, 1, plugin.render, plugin, 0, plugin.priority);
      if (tween !== _quickTween) {
        ptLookup = tween._ptLookup[tween._targets.indexOf(target)];
        i = plugin._props.length;
        while (i--) {
          ptLookup[plugin._props[i]] = pt;
        }
      }
    }
    return plugin;
  };
  var _overwritingTween;
  var _forceAllPropTweens;
  var _initTween = function _initTween2(tween, time, tTime) {
    var vars = tween.vars, ease = vars.ease, startAt = vars.startAt, immediateRender = vars.immediateRender, lazy = vars.lazy, onUpdate = vars.onUpdate, runBackwards = vars.runBackwards, yoyoEase = vars.yoyoEase, keyframes = vars.keyframes, autoRevert = vars.autoRevert, dur = tween._dur, prevStartAt = tween._startAt, targets = tween._targets, parent = tween.parent, fullTargets = parent && parent.data === "nested" ? parent.vars.targets : targets, autoOverwrite = tween._overwrite === "auto" && !_suppressOverwrites, tl = tween.timeline, reverseEase = vars.easeReverse || yoyoEase, cleanVars, i, p, pt, target, hasPriority, gsData, harness, plugin, ptLookup, index, harnessVars, overwritten;
    tl && (!keyframes || !ease) && (ease = "none");
    tween._ease = _parseEase(ease, _defaults.ease);
    tween._rEase = reverseEase && (_parseEase(reverseEase) || tween._ease);
    tween._from = !tl && !!vars.runBackwards;
    if (tween._from) tween.ratio = 1;
    if (!tl || keyframes && !vars.stagger) {
      harness = targets[0] ? _getCache(targets[0]).harness : 0;
      harnessVars = harness && vars[harness.prop];
      cleanVars = _copyExcluding(vars, _reservedProps);
      if (prevStartAt) {
        prevStartAt._zTime < 0 && prevStartAt.progress(1);
        time < 0 && runBackwards && immediateRender && !autoRevert ? prevStartAt.render(-1, true) : prevStartAt.revert(runBackwards && dur ? _revertConfigNoKill : _startAtRevertConfig);
        prevStartAt._lazy = 0;
      }
      if (startAt) {
        _removeFromParent(tween._startAt = Tween.set(targets, _setDefaults({
          data: "isStart",
          overwrite: false,
          parent,
          immediateRender: true,
          lazy: !prevStartAt && _isNotFalse(lazy),
          startAt: null,
          delay: 0,
          onUpdate: onUpdate && function() {
            return _callback(tween, "onUpdate");
          },
          stagger: 0
        }, startAt)));
        tween._startAt._dp = 0;
        tween._startAt._sat = tween;
        time < 0 && (_reverting || !immediateRender && !autoRevert) && tween._startAt.revert(_revertConfigNoKill);
        if (immediateRender) {
          if (dur && time <= 0 && tTime <= 0) {
            time && (tween._zTime = time);
            return;
          }
        }
      } else if (runBackwards && dur) {
        if (!prevStartAt) {
          time && (immediateRender = false);
          p = _setDefaults({
            overwrite: false,
            data: "isFromStart",
            //we tag the tween with as "isFromStart" so that if [inside a plugin] we need to only do something at the very END of a tween, we have a way of identifying this tween as merely the one that's setting the beginning values for a "from()" tween. For example, clearProps in CSSPlugin should only get applied at the very END of a tween and without this tag, from(...{height:100, clearProps:"height", delay:1}) would wipe the height at the beginning of the tween and after 1 second, it'd kick back in.
            lazy: immediateRender && !prevStartAt && _isNotFalse(lazy),
            immediateRender,
            //zero-duration tweens render immediately by default, but if we're not specifically instructed to render this tween immediately, we should skip this and merely _init() to record the starting values (rendering them immediately would push them to completion which is wasteful in that case - we'd have to render(-1) immediately after)
            stagger: 0,
            parent
            //ensures that nested tweens that had a stagger are handled properly, like gsap.from(".class", {y: gsap.utils.wrap([-100,100]), stagger: 0.5})
          }, cleanVars);
          harnessVars && (p[harness.prop] = harnessVars);
          _removeFromParent(tween._startAt = Tween.set(targets, p));
          tween._startAt._dp = 0;
          tween._startAt._sat = tween;
          time < 0 && (_reverting ? tween._startAt.revert(_revertConfigNoKill) : tween._startAt.render(-1, true));
          tween._zTime = time;
          if (!immediateRender) {
            _initTween2(tween._startAt, _tinyNum, _tinyNum);
          } else if (!time) {
            return;
          }
        }
      }
      tween._pt = tween._ptCache = 0;
      lazy = dur && _isNotFalse(lazy) || lazy && !dur;
      for (i = 0; i < targets.length; i++) {
        target = targets[i];
        gsData = target._gsap || _harness(targets)[i]._gsap;
        tween._ptLookup[i] = ptLookup = {};
        _lazyLookup[gsData.id] && _lazyTweens.length && _lazyRender();
        index = fullTargets === targets ? i : fullTargets.indexOf(target);
        if (harness && (plugin = new harness()).init(target, harnessVars || cleanVars, tween, index, fullTargets) !== false) {
          tween._pt = pt = new PropTween(tween._pt, target, plugin.name, 0, 1, plugin.render, plugin, 0, plugin.priority);
          plugin._props.forEach(function(name) {
            ptLookup[name] = pt;
          });
          plugin.priority && (hasPriority = 1);
        }
        if (!harness || harnessVars) {
          for (p in cleanVars) {
            if (_plugins[p] && (plugin = _checkPlugin(p, cleanVars, tween, index, target, fullTargets))) {
              plugin.priority && (hasPriority = 1);
            } else {
              ptLookup[p] = pt = _addPropTween.call(tween, target, p, "get", cleanVars[p], index, fullTargets, 0, vars.stringFilter);
            }
          }
        }
        tween._op && tween._op[i] && tween.kill(target, tween._op[i]);
        if (autoOverwrite && tween._pt) {
          _overwritingTween = tween;
          _globalTimeline.killTweensOf(target, ptLookup, tween.globalTime(time));
          overwritten = !tween.parent;
          _overwritingTween = 0;
        }
        tween._pt && lazy && (_lazyLookup[gsData.id] = 1);
      }
      hasPriority && _sortPropTweensByPriority(tween);
      tween._onInit && tween._onInit(tween);
    }
    tween._onUpdate = onUpdate;
    tween._initted = (!tween._op || tween._pt) && !overwritten;
    keyframes && time <= 0 && tl.render(_bigNum, true, true);
  };
  var _updatePropTweens = function _updatePropTweens2(tween, property, value, start, startIsRelative, ratio, time, skipRecursion) {
    var ptCache = (tween._pt && tween._ptCache || (tween._ptCache = {}))[property], pt, rootPT, lookup, i;
    if (!ptCache) {
      ptCache = tween._ptCache[property] = [];
      lookup = tween._ptLookup;
      i = tween._targets.length;
      while (i--) {
        pt = lookup[i][property];
        if (pt && pt.d && pt.d._pt) {
          pt = pt.d._pt;
          while (pt && pt.p !== property && pt.fp !== property) {
            pt = pt._next;
          }
        }
        if (!pt) {
          _forceAllPropTweens = 1;
          tween.vars[property] = "+=0";
          _initTween(tween, time);
          _forceAllPropTweens = 0;
          return skipRecursion ? _warn(property + " not eligible for reset. Try splitting into individual properties") : 1;
        }
        ptCache.push(pt);
      }
    }
    i = ptCache.length;
    while (i--) {
      rootPT = ptCache[i];
      pt = rootPT._pt || rootPT;
      pt.s = (start || start === 0) && !startIsRelative ? start : pt.s + (start || 0) + ratio * pt.c;
      pt.c = value - pt.s;
      rootPT.e && (rootPT.e = _round(value) + getUnit(rootPT.e));
      rootPT.b && (rootPT.b = pt.s + getUnit(rootPT.b));
    }
  };
  var _addAliasesToVars = function _addAliasesToVars2(targets, vars) {
    var harness = targets[0] ? _getCache(targets[0]).harness : 0, propertyAliases = harness && harness.aliases, copy, p, i, aliases;
    if (!propertyAliases) {
      return vars;
    }
    copy = _merge({}, vars);
    for (p in propertyAliases) {
      if (p in copy) {
        aliases = propertyAliases[p].split(",");
        i = aliases.length;
        while (i--) {
          copy[aliases[i]] = copy[p];
        }
      }
    }
    return copy;
  };
  var _parseKeyframe = function _parseKeyframe2(prop, obj, allProps, easeEach) {
    var ease = obj.ease || easeEach || "power1.inOut", p, a;
    if (_isArray(obj)) {
      a = allProps[prop] || (allProps[prop] = []);
      obj.forEach(function(value, i) {
        return a.push({
          t: i / (obj.length - 1) * 100,
          v: value,
          e: ease
        });
      });
    } else {
      for (p in obj) {
        a = allProps[p] || (allProps[p] = []);
        p === "ease" || a.push({
          t: parseFloat(prop),
          v: obj[p],
          e: ease
        });
      }
    }
  };
  var _parseFuncOrString = function _parseFuncOrString2(value, tween, i, target, targets) {
    return _isFunction(value) ? value.call(tween, i, target, targets) : _isString(value) && ~value.indexOf("random(") ? _replaceRandom(value) : value;
  };
  var _staggerTweenProps = _callbackNames + "repeat,repeatDelay,yoyo,repeatRefresh,yoyoEase,easeReverse,autoRevert";
  var _staggerPropsToSkip = {};
  _forEachName(_staggerTweenProps + ",id,stagger,delay,duration,paused,scrollTrigger", function(name) {
    return _staggerPropsToSkip[name] = 1;
  });
  _staggerTweenProps = _staggerTweenProps.split(",");
  var Tween = /* @__PURE__ */ (function(_Animation2) {
    _inheritsLoose(Tween2, _Animation2);
    function Tween2(targets, vars, position, skipInherit) {
      var _this3;
      if (typeof vars === "number") {
        position.duration = vars;
        vars = position;
        position = null;
      }
      _this3 = _Animation2.call(this, skipInherit ? vars : _inheritDefaults(vars)) || this;
      var _this3$vars = _this3.vars, duration = _this3$vars.duration, delay = _this3$vars.delay, immediateRender = _this3$vars.immediateRender, stagger = _this3$vars.stagger, overwrite = _this3$vars.overwrite, keyframes = _this3$vars.keyframes, defaults2 = _this3$vars.defaults, scrollTrigger = _this3$vars.scrollTrigger, parent = vars.parent || _globalTimeline, parsedTargets = (_isArray(targets) || _isTypedArray(targets) ? _isNumber(targets[0]) : "length" in vars) ? [targets] : toArray(targets), tl, i, copy, l, p, curTarget, staggerFunc, staggerVarsToMerge;
      _this3._targets = parsedTargets.length ? _harness(parsedTargets) : _warn("GSAP target " + targets + " not found. https://gsap.com", !_config.nullTargetWarn) || [];
      _this3._ptLookup = [];
      _this3._overwrite = overwrite;
      if (keyframes || stagger || _isFuncOrString(duration) || _isFuncOrString(delay)) {
        vars = _this3.vars;
        var easeReverse = vars.easeReverse || vars.yoyoEase;
        tl = _this3.timeline = new Timeline({
          data: "nested",
          defaults: defaults2 || {},
          targets: parent && parent.data === "nested" ? parent.vars.targets : parsedTargets
        });
        tl.kill();
        tl.parent = tl._dp = _assertThisInitialized(_this3);
        tl._start = 0;
        if (stagger || _isFuncOrString(duration) || _isFuncOrString(delay)) {
          l = parsedTargets.length;
          staggerFunc = stagger && distribute(stagger);
          if (_isObject(stagger)) {
            for (p in stagger) {
              if (~_staggerTweenProps.indexOf(p)) {
                staggerVarsToMerge || (staggerVarsToMerge = {});
                staggerVarsToMerge[p] = stagger[p];
              }
            }
          }
          for (i = 0; i < l; i++) {
            copy = _copyExcluding(vars, _staggerPropsToSkip);
            copy.stagger = 0;
            easeReverse && (copy.easeReverse = easeReverse);
            staggerVarsToMerge && _merge(copy, staggerVarsToMerge);
            curTarget = parsedTargets[i];
            copy.duration = +_parseFuncOrString(duration, _assertThisInitialized(_this3), i, curTarget, parsedTargets);
            copy.delay = (+_parseFuncOrString(delay, _assertThisInitialized(_this3), i, curTarget, parsedTargets) || 0) - _this3._delay;
            if (!stagger && l === 1 && copy.delay) {
              _this3._delay = delay = copy.delay;
              _this3._start += delay;
              copy.delay = 0;
            }
            tl.to(curTarget, copy, staggerFunc ? staggerFunc(i, curTarget, parsedTargets) : 0);
            tl._ease = _easeMap.none;
          }
          tl.duration() ? duration = delay = 0 : _this3.timeline = 0;
        } else if (keyframes) {
          _inheritDefaults(_setDefaults(tl.vars.defaults, {
            ease: "none"
          }));
          tl._ease = _parseEase(keyframes.ease || vars.ease || "none");
          var time = 0, a, kf, v;
          if (_isArray(keyframes)) {
            keyframes.forEach(function(frame) {
              return tl.to(parsedTargets, frame, ">");
            });
            tl.duration();
          } else {
            copy = {};
            for (p in keyframes) {
              p === "ease" || p === "easeEach" || _parseKeyframe(p, keyframes[p], copy, keyframes.easeEach);
            }
            for (p in copy) {
              a = copy[p].sort(function(a2, b) {
                return a2.t - b.t;
              });
              time = 0;
              for (i = 0; i < a.length; i++) {
                kf = a[i];
                v = {
                  ease: kf.e,
                  duration: (kf.t - (i ? a[i - 1].t : 0)) / 100 * duration
                };
                v[p] = kf.v;
                tl.to(parsedTargets, v, time);
                time += v.duration;
              }
            }
            tl.duration() < duration && tl.to({}, {
              duration: duration - tl.duration()
            });
          }
        }
        duration || _this3.duration(duration = tl.duration());
      } else {
        _this3.timeline = 0;
      }
      if (overwrite === true && !_suppressOverwrites) {
        _overwritingTween = _assertThisInitialized(_this3);
        _globalTimeline.killTweensOf(parsedTargets);
        _overwritingTween = 0;
      }
      _addToTimeline(parent, _assertThisInitialized(_this3), position);
      vars.reversed && _this3.reverse();
      vars.paused && _this3.paused(true);
      if (immediateRender || !duration && !keyframes && _this3._start === _roundPrecise(parent._time) && _isNotFalse(immediateRender) && _hasNoPausedAncestors(_assertThisInitialized(_this3)) && parent.data !== "nested") {
        _this3._tTime = -_tinyNum;
        _this3.render(Math.max(0, -delay) || 0);
      }
      scrollTrigger && _scrollTrigger(_assertThisInitialized(_this3), scrollTrigger);
      return _this3;
    }
    var _proto3 = Tween2.prototype;
    _proto3.render = function render3(totalTime, suppressEvents, force) {
      var prevTime = this._time, tDur = this._tDur, dur = this._dur, isNegative = totalTime < 0, tTime = totalTime > tDur - _tinyNum && !isNegative ? tDur : totalTime < _tinyNum ? 0 : totalTime, time, pt, iteration, cycleDuration, prevIteration, isYoyo, ratio, timeline2;
      if (!dur) {
        _renderZeroDurationTween(this, totalTime, suppressEvents, force);
      } else if (tTime !== this._tTime || !totalTime || force || !this._initted && this._tTime || this._startAt && this._zTime < 0 !== isNegative || this._lazy) {
        time = tTime;
        timeline2 = this.timeline;
        if (this._repeat) {
          cycleDuration = dur + this._rDelay;
          if (this._repeat < -1 && isNegative) {
            return this.totalTime(cycleDuration * 100 + totalTime, suppressEvents, force);
          }
          time = _roundPrecise(tTime % cycleDuration);
          if (tTime === tDur) {
            iteration = this._repeat;
            time = dur;
          } else {
            prevIteration = _roundPrecise(tTime / cycleDuration);
            iteration = ~~prevIteration;
            if (iteration && iteration === prevIteration) {
              time = dur;
              iteration--;
            } else if (time > dur) {
              time = dur;
            }
          }
          isYoyo = this._yoyo && iteration & 1;
          if (isYoyo) time = dur - time;
          prevIteration = _animationCycle(this._tTime, cycleDuration);
          if (time === prevTime && !force && this._initted && iteration === prevIteration) {
            this._tTime = tTime;
            return this;
          }
          if (iteration !== prevIteration) {
            if (this.vars.repeatRefresh && !isYoyo && !this._lock && time !== cycleDuration && this._initted) {
              this._lock = force = 1;
              this.render(_roundPrecise(cycleDuration * iteration), true).invalidate()._lock = 0;
            }
          }
        }
        if (!this._initted) {
          if (_attemptInitTween(this, isNegative ? totalTime : time, force, suppressEvents, tTime)) {
            this._tTime = 0;
            return this;
          }
          if (prevTime !== this._time && !(force && this.vars.repeatRefresh && iteration !== prevIteration)) {
            return this;
          }
          if (dur !== this._dur) {
            return this.render(totalTime, suppressEvents, force);
          }
        }
        if (this._rEase) {
          var inv = time < prevTime;
          if (inv !== this._inv) {
            var segDur = inv ? prevTime : dur - prevTime;
            this._inv = inv;
            if (this._from) this.ratio = 1 - this.ratio;
            this._invRatio = this.ratio;
            this._invTime = prevTime;
            this._invRecip = segDur ? (inv ? -1 : 1) / segDur : 0;
            this._invScale = inv ? -this.ratio : 1 - this.ratio;
            this._invEase = inv ? this._rEase : this._ease;
          }
          this.ratio = ratio = this._invRatio + this._invScale * this._invEase((time - this._invTime) * this._invRecip);
        } else {
          this.ratio = ratio = this._ease(time / dur);
        }
        if (this._from) this.ratio = ratio = 1 - ratio;
        this._tTime = tTime;
        this._time = time;
        if (!this._act && this._ts) {
          this._act = 1;
          this._lazy = 0;
        }
        if (!prevTime && tTime && !suppressEvents && !prevIteration) {
          _callback(this, "onStart");
          if (this._tTime !== tTime) {
            return this;
          }
        }
        pt = this._pt;
        while (pt) {
          pt.r(ratio, pt.d);
          pt = pt._next;
        }
        timeline2 && timeline2.render(totalTime < 0 ? totalTime : timeline2._dur * timeline2._ease(time / this._dur), suppressEvents, force) || this._startAt && (this._zTime = totalTime);
        if (this._onUpdate && !suppressEvents) {
          isNegative && _rewindStartAt(this, totalTime, suppressEvents, force);
          _callback(this, "onUpdate");
        }
        this._repeat && iteration !== prevIteration && this.vars.onRepeat && !suppressEvents && this.parent && _callback(this, "onRepeat");
        if ((tTime === this._tDur || !tTime) && this._tTime === tTime) {
          isNegative && !this._onUpdate && _rewindStartAt(this, totalTime, true, true);
          (totalTime || !dur) && (tTime === this._tDur && this._ts > 0 || !tTime && this._ts < 0) && _removeFromParent(this, 1);
          if (!suppressEvents && !(isNegative && !prevTime) && (tTime || prevTime || isYoyo)) {
            _callback(this, tTime === tDur ? "onComplete" : "onReverseComplete", true);
            this._prom && !(tTime < tDur && this.timeScale() > 0) && this._prom();
          }
        }
      }
      return this;
    };
    _proto3.targets = function targets() {
      return this._targets;
    };
    _proto3.invalidate = function invalidate(soft) {
      (!soft || !this.vars.runBackwards) && (this._startAt = 0);
      this._pt = this._op = this._onUpdate = this._lazy = this.ratio = 0;
      this._ptLookup = [];
      this.timeline && this.timeline.invalidate(soft);
      return _Animation2.prototype.invalidate.call(this, soft);
    };
    _proto3.resetTo = function resetTo(property, value, start, startIsRelative, skipRecursion) {
      _tickerActive || _ticker.wake();
      this._ts || this.play();
      var time = Math.min(this._dur, (this._dp._time - this._start) * this._ts), ratio;
      this._initted || _initTween(this, time);
      ratio = this._ease(time / this._dur);
      if (_updatePropTweens(this, property, value, start, startIsRelative, ratio, time, skipRecursion)) {
        return this.resetTo(property, value, start, startIsRelative, 1);
      }
      _alignPlayhead(this, 0);
      this.parent || _addLinkedListItem(this._dp, this, "_first", "_last", this._dp._sort ? "_start" : 0);
      return this.render(0);
    };
    _proto3.kill = function kill(targets, vars) {
      if (vars === void 0) {
        vars = "all";
      }
      if (!targets && (!vars || vars === "all")) {
        this._lazy = this._pt = 0;
        this.parent ? _interrupt(this) : this.scrollTrigger && this.scrollTrigger.kill(!!_reverting);
        return this;
      }
      if (this.timeline) {
        var tDur = this.timeline.totalDuration();
        this.timeline.killTweensOf(targets, vars, _overwritingTween && _overwritingTween.vars.overwrite !== true)._first || _interrupt(this);
        this.parent && tDur !== this.timeline.totalDuration() && _setDuration(this, this._dur * this.timeline._tDur / tDur, 0, 1);
        return this;
      }
      var parsedTargets = this._targets, killingTargets = targets ? toArray(targets) : parsedTargets, propTweenLookup = this._ptLookup, firstPT = this._pt, overwrittenProps, curLookup, curOverwriteProps, props, p, pt, i;
      if ((!vars || vars === "all") && _arraysMatch(parsedTargets, killingTargets)) {
        vars === "all" && (this._pt = 0);
        return _interrupt(this);
      }
      overwrittenProps = this._op = this._op || [];
      if (vars !== "all") {
        if (_isString(vars)) {
          p = {};
          _forEachName(vars, function(name) {
            return p[name] = 1;
          });
          vars = p;
        }
        vars = _addAliasesToVars(parsedTargets, vars);
      }
      i = parsedTargets.length;
      while (i--) {
        if (~killingTargets.indexOf(parsedTargets[i])) {
          curLookup = propTweenLookup[i];
          if (vars === "all") {
            overwrittenProps[i] = vars;
            props = curLookup;
            curOverwriteProps = {};
          } else {
            curOverwriteProps = overwrittenProps[i] = overwrittenProps[i] || {};
            props = vars;
          }
          for (p in props) {
            pt = curLookup && curLookup[p];
            if (pt) {
              if (!("kill" in pt.d) || pt.d.kill(p) === true) {
                _removeLinkedListItem(this, pt, "_pt");
              }
              delete curLookup[p];
            }
            if (curOverwriteProps !== "all") {
              curOverwriteProps[p] = 1;
            }
          }
        }
      }
      this._initted && !this._pt && firstPT && _interrupt(this);
      return this;
    };
    Tween2.to = function to(targets, vars) {
      return new Tween2(targets, vars, arguments[2]);
    };
    Tween2.from = function from(targets, vars) {
      return _createTweenType(1, arguments);
    };
    Tween2.delayedCall = function delayedCall(delay, callback, params, scope) {
      return new Tween2(callback, 0, {
        immediateRender: false,
        lazy: false,
        overwrite: false,
        delay,
        onComplete: callback,
        onReverseComplete: callback,
        onCompleteParams: params,
        onReverseCompleteParams: params,
        callbackScope: scope
      });
    };
    Tween2.fromTo = function fromTo(targets, fromVars, toVars) {
      return _createTweenType(2, arguments);
    };
    Tween2.set = function set(targets, vars) {
      vars.duration = 0;
      vars.repeatDelay || (vars.repeat = 0);
      return new Tween2(targets, vars);
    };
    Tween2.killTweensOf = function killTweensOf(targets, props, onlyActive) {
      return _globalTimeline.killTweensOf(targets, props, onlyActive);
    };
    return Tween2;
  })(Animation);
  _setDefaults(Tween.prototype, {
    _targets: [],
    _lazy: 0,
    _startAt: 0,
    _op: 0,
    _onInit: 0
  });
  _forEachName("staggerTo,staggerFrom,staggerFromTo", function(name) {
    Tween[name] = function() {
      var tl = new Timeline(), params = _slice.call(arguments, 0);
      params.splice(name === "staggerFromTo" ? 5 : 4, 0, 0);
      return tl[name].apply(tl, params);
    };
  });
  var _setterPlain = function _setterPlain2(target, property, value) {
    return target[property] = value;
  };
  var _setterFunc = function _setterFunc2(target, property, value) {
    return target[property](value);
  };
  var _setterFuncWithParam = function _setterFuncWithParam2(target, property, value, data) {
    return target[property](data.fp, value);
  };
  var _setterAttribute = function _setterAttribute2(target, property, value) {
    return target.setAttribute(property, value);
  };
  var _getSetter = function _getSetter2(target, property) {
    return _isFunction(target[property]) ? _setterFunc : _isUndefined(target[property]) && target.setAttribute ? _setterAttribute : _setterPlain;
  };
  var _renderPlain = function _renderPlain2(ratio, data) {
    return data.set(data.t, data.p, Math.round((data.s + data.c * ratio) * 1e6) / 1e6, data);
  };
  var _renderBoolean = function _renderBoolean2(ratio, data) {
    return data.set(data.t, data.p, !!(data.s + data.c * ratio), data);
  };
  var _renderComplexString = function _renderComplexString2(ratio, data) {
    var pt = data._pt, s = "";
    if (!ratio && data.b) {
      s = data.b;
    } else if (ratio === 1 && data.e) {
      s = data.e;
    } else {
      while (pt) {
        s = pt.p + (pt.m ? pt.m(pt.s + pt.c * ratio) : Math.round((pt.s + pt.c * ratio) * 1e4) / 1e4) + s;
        pt = pt._next;
      }
      s += data.c;
    }
    data.set(data.t, data.p, s, data);
  };
  var _renderPropTweens = function _renderPropTweens2(ratio, data) {
    var pt = data._pt;
    while (pt) {
      pt.r(ratio, pt.d);
      pt = pt._next;
    }
  };
  var _addPluginModifier = function _addPluginModifier2(modifier, tween, target, property) {
    var pt = this._pt, next;
    while (pt) {
      next = pt._next;
      pt.p === property && pt.modifier(modifier, tween, target);
      pt = next;
    }
  };
  var _killPropTweensOf = function _killPropTweensOf2(property) {
    var pt = this._pt, hasNonDependentRemaining, next;
    while (pt) {
      next = pt._next;
      if (pt.p === property && !pt.op || pt.op === property) {
        _removeLinkedListItem(this, pt, "_pt");
      } else if (!pt.dep) {
        hasNonDependentRemaining = 1;
      }
      pt = next;
    }
    return !hasNonDependentRemaining;
  };
  var _setterWithModifier = function _setterWithModifier2(target, property, value, data) {
    data.mSet(target, property, data.m.call(data.tween, value, data.mt), data);
  };
  var _sortPropTweensByPriority = function _sortPropTweensByPriority2(parent) {
    var pt = parent._pt, next, pt2, first, last;
    while (pt) {
      next = pt._next;
      pt2 = first;
      while (pt2 && pt2.pr > pt.pr) {
        pt2 = pt2._next;
      }
      if (pt._prev = pt2 ? pt2._prev : last) {
        pt._prev._next = pt;
      } else {
        first = pt;
      }
      if (pt._next = pt2) {
        pt2._prev = pt;
      } else {
        last = pt;
      }
      pt = next;
    }
    parent._pt = first;
  };
  var PropTween = /* @__PURE__ */ (function() {
    function PropTween2(next, target, prop, start, change, renderer, data, setter, priority) {
      this.t = target;
      this.s = start;
      this.c = change;
      this.p = prop;
      this.r = renderer || _renderPlain;
      this.d = data || this;
      this.set = setter || _setterPlain;
      this.pr = priority || 0;
      this._next = next;
      if (next) {
        next._prev = this;
      }
    }
    var _proto4 = PropTween2.prototype;
    _proto4.modifier = function modifier(func, tween, target) {
      this.mSet = this.mSet || this.set;
      this.set = _setterWithModifier;
      this.m = func;
      this.mt = target;
      this.tween = tween;
    };
    return PropTween2;
  })();
  _forEachName(_callbackNames + "parent,duration,ease,delay,overwrite,runBackwards,startAt,yoyo,immediateRender,repeat,repeatDelay,data,paused,reversed,lazy,callbackScope,stringFilter,id,yoyoEase,stagger,inherit,repeatRefresh,keyframes,autoRevert,scrollTrigger,easeReverse", function(name) {
    return _reservedProps[name] = 1;
  });
  _globals.TweenMax = _globals.TweenLite = Tween;
  _globals.TimelineLite = _globals.TimelineMax = Timeline;
  _globalTimeline = new Timeline({
    sortChildren: false,
    defaults: _defaults,
    autoRemoveChildren: true,
    id: "root",
    smoothChildTiming: true
  });
  _config.stringFilter = _colorStringFilter;
  var _media = [];
  var _listeners = {};
  var _emptyArray = [];
  var _lastMediaTime = 0;
  var _contextID = 0;
  var _dispatch = function _dispatch2(type) {
    return (_listeners[type] || _emptyArray).map(function(f) {
      return f();
    });
  };
  var _onMediaChange = function _onMediaChange2() {
    var time = Date.now(), matches = [];
    if (time - _lastMediaTime > 2) {
      _dispatch("matchMediaInit");
      _media.forEach(function(c) {
        var queries = c.queries, conditions = c.conditions, match, p, anyMatch, toggled;
        for (p in queries) {
          match = _win.matchMedia(queries[p]).matches;
          match && (anyMatch = 1);
          if (match !== conditions[p]) {
            conditions[p] = match;
            toggled = 1;
          }
        }
        if (toggled) {
          c.revert();
          anyMatch && matches.push(c);
        }
      });
      _dispatch("matchMediaRevert");
      matches.forEach(function(c) {
        return c.onMatch(c, function(func) {
          return c.add(null, func);
        });
      });
      _lastMediaTime = time;
      _dispatch("matchMedia");
    }
  };
  var Context = /* @__PURE__ */ (function() {
    function Context2(func, scope) {
      this.selector = scope && selector(scope);
      this.data = [];
      this._r = [];
      this.isReverted = false;
      this.id = _contextID++;
      func && this.add(func);
    }
    var _proto5 = Context2.prototype;
    _proto5.add = function add(name, func, scope) {
      if (_isFunction(name)) {
        scope = func;
        func = name;
        name = _isFunction;
      }
      var self = this, f = function f2() {
        var prev = _context, prevSelector = self.selector, result;
        prev && prev !== self && prev.data.push(self);
        scope && (self.selector = selector(scope));
        _context = self;
        result = func.apply(self, arguments);
        _isFunction(result) && self._r.push(result);
        _context = prev;
        self.selector = prevSelector;
        self.isReverted = false;
        return result;
      };
      self.last = f;
      return name === _isFunction ? f(self, function(func2) {
        return self.add(null, func2);
      }) : name ? self[name] = f : f;
    };
    _proto5.ignore = function ignore(func) {
      var prev = _context;
      _context = null;
      func(this);
      _context = prev;
    };
    _proto5.getTweens = function getTweens() {
      var a = [];
      this.data.forEach(function(e) {
        return e instanceof Context2 ? a.push.apply(a, e.getTweens()) : e instanceof Tween && !(e.parent && e.parent.data === "nested") && a.push(e);
      });
      return a;
    };
    _proto5.clear = function clear() {
      this._r.length = this.data.length = 0;
    };
    _proto5.kill = function kill(revert, matchMedia2) {
      var _this4 = this;
      if (revert) {
        (function() {
          var tweens = _this4.getTweens(), i2 = _this4.data.length, t;
          while (i2--) {
            t = _this4.data[i2];
            if (t.data === "isFlip") {
              t.revert();
              t.getChildren(true, true, false).forEach(function(tween) {
                return tweens.splice(tweens.indexOf(tween), 1);
              });
            }
          }
          tweens.map(function(t2) {
            return {
              g: t2._dur || t2._delay || t2._sat && !t2._sat.vars.immediateRender ? t2.globalTime(0) : -Infinity,
              t: t2
            };
          }).sort(function(a, b) {
            return b.g - a.g || -Infinity;
          }).forEach(function(o) {
            return o.t.revert(revert);
          });
          i2 = _this4.data.length;
          while (i2--) {
            t = _this4.data[i2];
            if (t instanceof Timeline) {
              if (t.data !== "nested") {
                t.scrollTrigger && t.scrollTrigger.revert();
                t.kill();
              }
            } else {
              !(t instanceof Tween) && t.revert && t.revert(revert);
            }
          }
          _this4._r.forEach(function(f) {
            return f(revert, _this4);
          });
          _this4.isReverted = true;
        })();
      } else {
        this.data.forEach(function(e) {
          return e.kill && e.kill();
        });
      }
      this.clear();
      if (matchMedia2) {
        var i = _media.length;
        while (i--) {
          _media[i].id === this.id && _media.splice(i, 1);
        }
        this._mqs && this._mqs.forEach(function(mq) {
          return mq.removeListener ? mq.removeListener(_onMediaChange) : mq.removeEventListener("change", _onMediaChange);
        });
        this._mqs = null;
      }
    };
    _proto5.revert = function revert(config3) {
      this.kill(config3 || {});
    };
    return Context2;
  })();
  var MatchMedia = /* @__PURE__ */ (function() {
    function MatchMedia2(scope) {
      this.contexts = [];
      this.scope = scope;
      _context && _context.data.push(this);
    }
    var _proto6 = MatchMedia2.prototype;
    _proto6.add = function add(conditions, func, scope) {
      _isObject(conditions) || (conditions = {
        matches: conditions
      });
      var context3 = new Context(0, scope || this.scope), cond = context3.conditions = {}, mq, p, active;
      _context && !context3.selector && (context3.selector = _context.selector);
      this.contexts.push(context3);
      func = context3.add("onMatch", func);
      context3.queries = conditions;
      for (p in conditions) {
        if (p === "all") {
          active = 1;
        } else {
          mq = _win.matchMedia(conditions[p]);
          if (mq) {
            _media.indexOf(context3) < 0 && _media.push(context3);
            (cond[p] = mq.matches) && (active = 1);
            mq.addListener ? mq.addListener(_onMediaChange) : mq.addEventListener("change", _onMediaChange);
            (context3._mqs || (context3._mqs = [])).push(mq);
          }
        }
      }
      active && func(context3, function(f) {
        return context3.add(null, f);
      });
      return this;
    };
    _proto6.revert = function revert(config3) {
      this.kill(config3 || {});
    };
    _proto6.kill = function kill(revert) {
      this.contexts.forEach(function(c) {
        return c.kill(revert, true);
      });
    };
    return MatchMedia2;
  })();
  var _gsap = {
    registerPlugin: function registerPlugin() {
      for (var _len2 = arguments.length, args = new Array(_len2), _key2 = 0; _key2 < _len2; _key2++) {
        args[_key2] = arguments[_key2];
      }
      args.forEach(function(config3) {
        return _createPlugin(config3);
      });
    },
    timeline: function timeline(vars) {
      return new Timeline(vars);
    },
    getTweensOf: function getTweensOf(targets, onlyActive) {
      return _globalTimeline.getTweensOf(targets, onlyActive);
    },
    getProperty: function getProperty(target, property, unit, uncache) {
      _isString(target) && (target = toArray(target)[0]);
      var getter = _getCache(target || {}).get, format = unit ? _passThrough : _numericIfPossible;
      unit === "native" && (unit = "");
      return !target ? target : !property ? function(property2, unit2, uncache2) {
        return format((_plugins[property2] && _plugins[property2].get || getter)(target, property2, unit2, uncache2));
      } : format((_plugins[property] && _plugins[property].get || getter)(target, property, unit, uncache));
    },
    quickSetter: function quickSetter(target, property, unit) {
      target = toArray(target);
      if (target.length > 1) {
        var setters = target.map(function(t) {
          return gsap.quickSetter(t, property, unit);
        }), l = setters.length;
        return function(value) {
          var i = l;
          while (i--) {
            setters[i](value);
          }
        };
      }
      target = target[0] || {};
      var Plugin = _plugins[property], cache = _getCache(target), p = cache.harness && (cache.harness.aliases || {})[property] || property, setter = Plugin ? function(value) {
        var p2 = new Plugin();
        _quickTween._pt = 0;
        p2.init(target, unit ? value + unit : value, _quickTween, 0, [target]);
        p2.render(1, p2);
        _quickTween._pt && _renderPropTweens(1, _quickTween);
      } : cache.set(target, p);
      return Plugin ? setter : function(value) {
        return setter(target, p, unit ? value + unit : value, cache, 1);
      };
    },
    quickTo: function quickTo(target, property, vars) {
      var _setDefaults22;
      var tween = gsap.to(target, _setDefaults((_setDefaults22 = {}, _setDefaults22[property] = "+=0.1", _setDefaults22.paused = true, _setDefaults22.stagger = 0, _setDefaults22), vars || {})), func = function func2(value, start, startIsRelative) {
        return tween.resetTo(property, value, start, startIsRelative);
      };
      func.tween = tween;
      return func;
    },
    isTweening: function isTweening(targets) {
      return _globalTimeline.getTweensOf(targets, true).length > 0;
    },
    defaults: function defaults(value) {
      value && value.ease && (value.ease = _parseEase(value.ease, _defaults.ease));
      return _mergeDeep(_defaults, value || {});
    },
    config: function config2(value) {
      return _mergeDeep(_config, value || {});
    },
    registerEffect: function registerEffect(_ref3) {
      var name = _ref3.name, effect = _ref3.effect, plugins = _ref3.plugins, defaults2 = _ref3.defaults, extendTimeline = _ref3.extendTimeline;
      (plugins || "").split(",").forEach(function(pluginName) {
        return pluginName && !_plugins[pluginName] && !_globals[pluginName] && _warn(name + " effect requires " + pluginName + " plugin.");
      });
      _effects[name] = function(targets, vars, tl) {
        return effect(toArray(targets), _setDefaults(vars || {}, defaults2), tl);
      };
      if (extendTimeline) {
        Timeline.prototype[name] = function(targets, vars, position) {
          return this.add(_effects[name](targets, _isObject(vars) ? vars : (position = vars) && {}, this), position);
        };
      }
    },
    registerEase: function registerEase(name, ease) {
      _easeMap[name] = _parseEase(ease);
    },
    parseEase: function parseEase(ease, defaultEase) {
      return arguments.length ? _parseEase(ease, defaultEase) : _easeMap;
    },
    getById: function getById(id) {
      return _globalTimeline.getById(id);
    },
    exportRoot: function exportRoot(vars, includeDelayedCalls) {
      if (vars === void 0) {
        vars = {};
      }
      var tl = new Timeline(vars), child, next;
      tl.smoothChildTiming = _isNotFalse(vars.smoothChildTiming);
      _globalTimeline.remove(tl);
      tl._dp = 0;
      tl._time = tl._tTime = _globalTimeline._time;
      child = _globalTimeline._first;
      while (child) {
        next = child._next;
        if (includeDelayedCalls || !(!child._dur && child instanceof Tween && child.vars.onComplete === child._targets[0])) {
          _addToTimeline(tl, child, child._start - child._delay);
        }
        child = next;
      }
      _addToTimeline(_globalTimeline, tl, 0);
      return tl;
    },
    context: function context(func, scope) {
      return func ? new Context(func, scope) : _context;
    },
    matchMedia: function matchMedia(scope) {
      return new MatchMedia(scope);
    },
    matchMediaRefresh: function matchMediaRefresh() {
      return _media.forEach(function(c) {
        var cond = c.conditions, found, p;
        for (p in cond) {
          if (cond[p]) {
            cond[p] = false;
            found = 1;
          }
        }
        found && c.revert();
      }) || _onMediaChange();
    },
    addEventListener: function addEventListener(type, callback) {
      var a = _listeners[type] || (_listeners[type] = []);
      ~a.indexOf(callback) || a.push(callback);
    },
    removeEventListener: function removeEventListener(type, callback) {
      var a = _listeners[type], i = a && a.indexOf(callback);
      i >= 0 && a.splice(i, 1);
    },
    utils: {
      wrap,
      wrapYoyo,
      distribute,
      random,
      snap,
      normalize,
      getUnit,
      clamp,
      splitColor,
      toArray,
      selector,
      mapRange,
      pipe,
      unitize,
      interpolate,
      shuffle
    },
    install: _install,
    effects: _effects,
    ticker: _ticker,
    updateRoot: Timeline.updateRoot,
    plugins: _plugins,
    globalTimeline: _globalTimeline,
    core: {
      PropTween,
      globals: _addGlobal,
      Tween,
      Timeline,
      Animation,
      getCache: _getCache,
      _removeLinkedListItem,
      reverting: function reverting() {
        return _reverting;
      },
      context: function context2(toAdd) {
        if (toAdd && _context) {
          _context.data.push(toAdd);
          toAdd._ctx = _context;
        }
        return _context;
      },
      suppressOverwrites: function suppressOverwrites(value) {
        return _suppressOverwrites = value;
      }
    }
  };
  _forEachName("to,from,fromTo,delayedCall,set,killTweensOf", function(name) {
    return _gsap[name] = Tween[name];
  });
  _ticker.add(Timeline.updateRoot);
  _quickTween = _gsap.to({}, {
    duration: 0
  });
  var _getPluginPropTween = function _getPluginPropTween2(plugin, prop) {
    var pt = plugin._pt;
    while (pt && pt.p !== prop && pt.op !== prop && pt.fp !== prop) {
      pt = pt._next;
    }
    return pt;
  };
  var _addModifiers = function _addModifiers2(tween, modifiers) {
    var targets = tween._targets, p, i, pt;
    for (p in modifiers) {
      i = targets.length;
      while (i--) {
        pt = tween._ptLookup[i][p];
        if (pt && (pt = pt.d)) {
          if (pt._pt) {
            pt = _getPluginPropTween(pt, p);
          }
          pt && pt.modifier && pt.modifier(modifiers[p], tween, targets[i], p);
        }
      }
    }
  };
  var _buildModifierPlugin = function _buildModifierPlugin2(name, modifier) {
    return {
      name,
      headless: 1,
      rawVars: 1,
      //don't pre-process function-based values or "random()" strings.
      init: function init4(target, vars, tween) {
        tween._onInit = function(tween2) {
          var temp, p;
          if (_isString(vars)) {
            temp = {};
            _forEachName(vars, function(name2) {
              return temp[name2] = 1;
            });
            vars = temp;
          }
          if (modifier) {
            temp = {};
            for (p in vars) {
              temp[p] = modifier(vars[p]);
            }
            vars = temp;
          }
          _addModifiers(tween2, vars);
        };
      }
    };
  };
  var gsap = _gsap.registerPlugin({
    name: "attr",
    init: function init(target, vars, tween, index, targets) {
      var p, pt, v;
      this.tween = tween;
      for (p in vars) {
        v = target.getAttribute(p) || "";
        pt = this.add(target, "setAttribute", (v || 0) + "", vars[p], index, targets, 0, 0, p);
        pt.op = p;
        pt.b = v;
        this._props.push(p);
      }
    },
    render: function render(ratio, data) {
      var pt = data._pt;
      while (pt) {
        _reverting ? pt.set(pt.t, pt.p, pt.b, pt) : pt.r(ratio, pt.d);
        pt = pt._next;
      }
    }
  }, {
    name: "endArray",
    headless: 1,
    init: function init2(target, value) {
      var i = value.length;
      while (i--) {
        this.add(target, i, target[i] || 0, value[i], 0, 0, 0, 0, 0, 1);
      }
    }
  }, _buildModifierPlugin("roundProps", _roundModifier), _buildModifierPlugin("modifiers"), _buildModifierPlugin("snap", snap)) || _gsap;
  Tween.version = Timeline.version = gsap.version = "3.15.1";
  _coreReady = 1;
  _windowExists() && _wake();
  var Power0 = _easeMap.Power0;
  var Power1 = _easeMap.Power1;
  var Power2 = _easeMap.Power2;
  var Power3 = _easeMap.Power3;
  var Power4 = _easeMap.Power4;
  var Linear = _easeMap.Linear;
  var Quad = _easeMap.Quad;
  var Cubic = _easeMap.Cubic;
  var Quart = _easeMap.Quart;
  var Quint = _easeMap.Quint;
  var Strong = _easeMap.Strong;
  var Elastic = _easeMap.Elastic;
  var Back = _easeMap.Back;
  var SteppedEase = _easeMap.SteppedEase;
  var Bounce = _easeMap.Bounce;
  var Sine = _easeMap.Sine;
  var Expo = _easeMap.Expo;
  var Circ = _easeMap.Circ;

  // ../home/sandbox/node_modules/gsap/CSSPlugin.js
  var _win2;
  var _doc2;
  var _docElement;
  var _pluginInitted;
  var _tempDiv;
  var _tempDivStyler;
  var _recentSetterPlugin;
  var _reverting2;
  var _windowExists3 = function _windowExists4() {
    return typeof window !== "undefined";
  };
  var _transformProps = {};
  var _RAD2DEG = 180 / Math.PI;
  var _DEG2RAD = Math.PI / 180;
  var _atan2 = Math.atan2;
  var _bigNum2 = 1e8;
  var _capsExp = /([A-Z])/g;
  var _horizontalExp = /(left|right|width|margin|padding|x)/i;
  var _complexExp = /[\s,\(]\S/;
  var _propertyAliases = {
    autoAlpha: "opacity,visibility",
    scale: "scaleX,scaleY",
    alpha: "opacity"
  };
  var _renderCSSProp = function _renderCSSProp2(ratio, data) {
    return data.set(data.t, data.p, Math.round((data.s + data.c * ratio) * 1e4) / 1e4 + data.u, data);
  };
  var _renderPropWithEnd = function _renderPropWithEnd2(ratio, data) {
    return data.set(data.t, data.p, ratio === 1 ? data.e : Math.round((data.s + data.c * ratio) * 1e4) / 1e4 + data.u, data);
  };
  var _renderCSSPropWithBeginning = function _renderCSSPropWithBeginning2(ratio, data) {
    return data.set(data.t, data.p, ratio ? Math.round((data.s + data.c * ratio) * 1e4) / 1e4 + data.u : data.b, data);
  };
  var _renderCSSPropWithBeginningAndEnd = function _renderCSSPropWithBeginningAndEnd2(ratio, data) {
    return data.set(data.t, data.p, ratio === 1 ? data.e : ratio ? Math.round((data.s + data.c * ratio) * 1e4) / 1e4 + data.u : data.b, data);
  };
  var _renderRoundedCSSProp = function _renderRoundedCSSProp2(ratio, data) {
    var value = data.s + data.c * ratio;
    data.set(data.t, data.p, ~~(value + (value < 0 ? -0.5 : 0.5)) + data.u, data);
  };
  var _renderNonTweeningValue = function _renderNonTweeningValue2(ratio, data) {
    return data.set(data.t, data.p, ratio ? data.e : data.b, data);
  };
  var _renderNonTweeningValueOnlyAtEnd = function _renderNonTweeningValueOnlyAtEnd2(ratio, data) {
    return data.set(data.t, data.p, ratio !== 1 ? data.b : data.e, data);
  };
  var _setterCSSStyle = function _setterCSSStyle2(target, property, value) {
    return target.style[property] = value;
  };
  var _setterCSSProp = function _setterCSSProp2(target, property, value) {
    return target.style.setProperty(property, value);
  };
  var _setterTransform = function _setterTransform2(target, property, value) {
    return target._gsap[property] = value;
  };
  var _setterScale = function _setterScale2(target, property, value) {
    return target._gsap.scaleX = target._gsap.scaleY = value;
  };
  var _setterScaleWithRender = function _setterScaleWithRender2(target, property, value, data, ratio) {
    var cache = target._gsap;
    cache.scaleX = cache.scaleY = value;
    cache.renderTransform(ratio, cache);
  };
  var _setterTransformWithRender = function _setterTransformWithRender2(target, property, value, data, ratio) {
    var cache = target._gsap;
    cache[property] = value;
    cache.renderTransform(ratio, cache);
  };
  var _transformProp = "transform";
  var _transformOriginProp = _transformProp + "Origin";
  var _saveStyle = function _saveStyle2(property, isNotCSS) {
    var _this = this;
    var target = this.target, style = target.style, cache = target._gsap;
    if (property in _transformProps && style) {
      this.tfm = this.tfm || {};
      if (property !== "transform") {
        property = _propertyAliases[property] || property;
        ~property.indexOf(",") ? property.split(",").forEach(function(a) {
          return _this.tfm[a] = _get(target, a);
        }) : this.tfm[property] = cache.x ? cache[property] : _get(target, property);
        property === _transformOriginProp && (this.tfm.zOrigin = cache.zOrigin);
      } else {
        return _propertyAliases.transform.split(",").forEach(function(p) {
          return _saveStyle2.call(_this, p, isNotCSS);
        });
      }
      if (this.props.indexOf(_transformProp) >= 0) {
        return;
      }
      if (cache.svg) {
        this.svgo = target.getAttribute("data-svg-origin");
        this.props.push(_transformOriginProp, isNotCSS, "");
      }
      property = _transformProp;
    }
    (style || isNotCSS) && this.props.push(property, isNotCSS, style[property]);
  };
  var _removeIndependentTransforms = function _removeIndependentTransforms2(style) {
    if (style.translate) {
      style.removeProperty("translate");
      style.removeProperty("scale");
      style.removeProperty("rotate");
    }
  };
  var _revertStyle = function _revertStyle2() {
    var props = this.props, target = this.target, style = target.style, cache = target._gsap, i, p;
    for (i = 0; i < props.length; i += 3) {
      if (!props[i + 1]) {
        props[i + 2] ? style[props[i]] = props[i + 2] : style.removeProperty(props[i].substr(0, 2) === "--" ? props[i] : props[i].replace(_capsExp, "-$1").toLowerCase());
      } else if (props[i + 1] === 2) {
        target[props[i]](props[i + 2]);
      } else {
        target[props[i]] = props[i + 2];
      }
    }
    if (this.tfm) {
      for (p in this.tfm) {
        cache[p] = this.tfm[p];
      }
      if (cache.svg) {
        cache.renderTransform();
        target.setAttribute("data-svg-origin", this.svgo || "");
      }
      i = _reverting2();
      if ((!i || !i.isStart) && !style[_transformProp]) {
        _removeIndependentTransforms(style);
        if (cache.zOrigin && style[_transformOriginProp]) {
          style[_transformOriginProp] += " " + cache.zOrigin + "px";
          cache.zOrigin = 0;
          cache.renderTransform();
        }
        cache.uncache = 1;
      }
    }
  };
  var _getStyleSaver = function _getStyleSaver2(target, properties) {
    var saver = {
      target,
      props: [],
      revert: _revertStyle,
      save: _saveStyle
    };
    target._gsap || gsap.core.getCache(target);
    properties && target.style && target.nodeType && properties.split(",").forEach(function(p) {
      return saver.save(p);
    });
    return saver;
  };
  var _supports3D;
  var _createElement = function _createElement2(type, ns) {
    var e = _doc2.createElementNS ? _doc2.createElementNS((ns || "http://www.w3.org/1999/xhtml").replace(/^https/, "http"), type) : _doc2.createElement(type);
    return e && e.style ? e : _doc2.createElement(type);
  };
  var _getComputedProperty = function _getComputedProperty2(target, property, skipPrefixFallback) {
    var cs = getComputedStyle(target);
    return cs[property] || cs.getPropertyValue(property.replace(_capsExp, "-$1").toLowerCase()) || cs.getPropertyValue(property) || !skipPrefixFallback && _getComputedProperty2(target, _checkPropPrefix(property) || property, 1) || "";
  };
  var _prefixes = "O,Moz,ms,Ms,Webkit".split(",");
  var _checkPropPrefix = function _checkPropPrefix2(property, element, preferPrefix) {
    var e = element || _tempDiv, s = e.style, i = 5;
    if (property in s && !preferPrefix) {
      return property;
    }
    property = property.charAt(0).toUpperCase() + property.substr(1);
    while (i-- && !(_prefixes[i] + property in s)) {
    }
    return i < 0 ? null : (i === 3 ? "ms" : i >= 0 ? _prefixes[i] : "") + property;
  };
  var _initCore = function _initCore2() {
    if (_windowExists3() && window.document) {
      _win2 = window;
      _doc2 = _win2.document;
      _docElement = _doc2.documentElement;
      _tempDiv = _createElement("div") || {
        style: {}
      };
      _tempDivStyler = _createElement("div");
      _transformProp = _checkPropPrefix(_transformProp);
      _transformOriginProp = _transformProp + "Origin";
      _tempDiv.style.cssText = "border-width:0;line-height:0;position:absolute;padding:0";
      _supports3D = !!_checkPropPrefix("perspective");
      _reverting2 = gsap.core.reverting;
      _pluginInitted = 1;
    }
  };
  var _getReparentedCloneBBox = function _getReparentedCloneBBox2(target) {
    var owner = target.ownerSVGElement, svg = _createElement("svg", owner && owner.getAttribute("xmlns") || "http://www.w3.org/2000/svg"), clone = target.cloneNode(true), bbox;
    clone.style.display = "block";
    svg.appendChild(clone);
    _docElement.appendChild(svg);
    try {
      bbox = clone.getBBox();
    } catch (e) {
    }
    svg.removeChild(clone);
    _docElement.removeChild(svg);
    return bbox;
  };
  var _getAttributeFallbacks = function _getAttributeFallbacks2(target, attributesArray) {
    var i = attributesArray.length;
    while (i--) {
      if (target.hasAttribute(attributesArray[i])) {
        return target.getAttribute(attributesArray[i]);
      }
    }
  };
  var _getBBox = function _getBBox2(target) {
    var bounds, cloned;
    try {
      bounds = target.getBBox();
    } catch (error) {
      bounds = _getReparentedCloneBBox(target);
      cloned = 1;
    }
    bounds && (bounds.width || bounds.height) || cloned || (bounds = _getReparentedCloneBBox(target));
    return bounds && !bounds.width && !bounds.x && !bounds.y ? {
      x: +_getAttributeFallbacks(target, ["x", "cx", "x1"]) || 0,
      y: +_getAttributeFallbacks(target, ["y", "cy", "y1"]) || 0,
      width: 0,
      height: 0
    } : bounds;
  };
  var _isSVG = function _isSVG2(e) {
    return !!(e.getCTM && (!e.parentNode || e.ownerSVGElement) && _getBBox(e));
  };
  var _removeProperty = function _removeProperty2(target, property) {
    if (property) {
      var style = target.style, first2Chars;
      if (property in _transformProps && property !== _transformOriginProp) {
        property = _transformProp;
      }
      if (style.removeProperty) {
        first2Chars = property.substr(0, 2);
        if (first2Chars === "ms" || property.substr(0, 6) === "webkit") {
          property = "-" + property;
        }
        style.removeProperty(first2Chars === "--" ? property : property.replace(_capsExp, "-$1").toLowerCase());
      } else {
        style.removeAttribute(property);
      }
    }
  };
  var _addNonTweeningPT = function _addNonTweeningPT2(plugin, target, property, beginning, end, onlySetAtEnd) {
    var pt = new PropTween(plugin._pt, target, property, 0, 1, onlySetAtEnd ? _renderNonTweeningValueOnlyAtEnd : _renderNonTweeningValue);
    plugin._pt = pt;
    pt.b = beginning;
    pt.e = end;
    plugin._props.push(property);
    return pt;
  };
  var _nonConvertibleUnits = {
    deg: 1,
    rad: 1,
    turn: 1
  };
  var _nonStandardLayouts = {
    grid: 1,
    flex: 1
  };
  var _convertToUnit = function _convertToUnit2(target, property, value, unit) {
    var curValue = parseFloat(value) || 0, curUnit = (value + "").trim().substr((curValue + "").length) || "px", style = _tempDiv.style, horizontal = _horizontalExp.test(property), isRootSVG = target.tagName.toLowerCase() === "svg", measureProperty = (isRootSVG ? "client" : "offset") + (horizontal ? "Width" : "Height"), amount = 100, toPixels = unit === "px", toPercent = unit === "%", px, parent, cache, isSVG;
    if (unit === curUnit || !curValue || _nonConvertibleUnits[unit] || _nonConvertibleUnits[curUnit]) {
      return curValue;
    }
    curUnit !== "px" && !toPixels && (curValue = _convertToUnit2(target, property, value, "px"));
    isSVG = target.getCTM && _isSVG(target);
    if ((toPercent || curUnit === "%") && (_transformProps[property] || ~property.indexOf("adius"))) {
      px = isSVG ? target.getBBox()[horizontal ? "width" : "height"] : target[measureProperty];
      return _round(toPercent ? curValue / px * amount : curValue / 100 * px);
    }
    style[horizontal ? "width" : "height"] = amount + (toPixels ? curUnit : unit);
    parent = unit !== "rem" && ~property.indexOf("adius") || unit === "em" && target.appendChild && !isRootSVG ? target : target.parentNode;
    if (isSVG) {
      parent = (target.ownerSVGElement || {}).parentNode;
    }
    if (!parent || parent === _doc2 || !parent.appendChild) {
      parent = _doc2.body;
    }
    cache = parent._gsap;
    if (cache && toPercent && cache.width && horizontal && cache.time === _ticker.time && !cache.uncache) {
      return _round(curValue / cache.width * amount);
    } else {
      if (toPercent && (property === "height" || property === "width")) {
        var v = target.style[property];
        target.style[property] = amount + unit;
        px = target[measureProperty];
        v ? target.style[property] = v : _removeProperty(target, property);
      } else {
        (toPercent || curUnit === "%") && !_nonStandardLayouts[_getComputedProperty(parent, "display")] && (style.position = _getComputedProperty(target, "position"));
        parent === target && (style.position = "static");
        parent.appendChild(_tempDiv);
        px = _tempDiv[measureProperty];
        parent.removeChild(_tempDiv);
        style.position = "absolute";
      }
      if (horizontal && toPercent) {
        cache = _getCache(parent);
        cache.time = _ticker.time;
        cache.width = parent[measureProperty];
      }
    }
    return _round(toPixels ? px * curValue / amount : px && curValue ? amount / px * curValue : 0);
  };
  var _get = function _get2(target, property, unit, uncache) {
    var value;
    _pluginInitted || _initCore();
    if (property in _propertyAliases && property !== "transform") {
      property = _propertyAliases[property];
      if (~property.indexOf(",")) {
        property = property.split(",")[0];
      }
    }
    if (_transformProps[property] && property !== "transform") {
      value = _parseTransform(target, uncache);
      value = property !== "transformOrigin" ? value[property] : value.svg ? value.origin : _firstTwoOnly(_getComputedProperty(target, _transformOriginProp)) + " " + value.zOrigin + "px";
    } else {
      value = target.style[property];
      if (!value || value === "auto" || uncache || ~(value + "").indexOf("calc(")) {
        value = _specialProps[property] && _specialProps[property](target, property, unit) || _getComputedProperty(target, property) || _getProperty(target, property) || (property === "opacity" ? 1 : 0);
      }
    }
    return unit && !~(value + "").trim().indexOf(" ") ? _convertToUnit(target, property, value, unit) + unit : value;
  };
  var _tweenComplexCSSString = function _tweenComplexCSSString2(target, prop, start, end) {
    if (!start || start === "none") {
      var p = _checkPropPrefix(prop, target, 1), s = p && _getComputedProperty(target, p, 1);
      if (s && s !== start) {
        prop = p;
        start = s;
      } else if (prop === "borderColor") {
        start = _getComputedProperty(target, "borderTopColor");
      }
    }
    var pt = new PropTween(this._pt, target.style, prop, 0, 1, _renderComplexString), index = 0, matchIndex = 0, a, result, startValues, startNum, color, startValue, endValue, endNum, chunk, endUnit, startUnit, endValues;
    pt.b = start;
    pt.e = end;
    start += "";
    end += "";
    if (end.substring(0, 6) === "var(--") {
      end = _getComputedProperty(target, end.substring(4, end.indexOf(")")));
    }
    if (end === "auto") {
      startValue = target.style[prop];
      target.style[prop] = end;
      end = _getComputedProperty(target, prop) || end;
      startValue ? target.style[prop] = startValue : _removeProperty(target, prop);
    }
    a = [start, end];
    _colorStringFilter(a);
    start = a[0];
    end = a[1];
    startValues = start.match(_numWithUnitExp) || [];
    endValues = end.match(_numWithUnitExp) || [];
    if (endValues.length) {
      while (result = _numWithUnitExp.exec(end)) {
        endValue = result[0];
        chunk = end.substring(index, result.index);
        if (color) {
          color = (color + 1) % 5;
        } else if (chunk.substr(-5) === "rgba(" || chunk.substr(-5) === "hsla(") {
          color = 1;
        }
        if (endValue !== (startValue = startValues[matchIndex++] || "")) {
          startNum = parseFloat(startValue) || 0;
          startUnit = startValue.substr((startNum + "").length);
          endValue.charAt(1) === "=" && (endValue = _parseRelative(startNum, endValue) + startUnit);
          endNum = parseFloat(endValue);
          endUnit = endValue.substr((endNum + "").length);
          index = _numWithUnitExp.lastIndex - endUnit.length;
          if (!endUnit) {
            endUnit = endUnit || _config.units[prop] || startUnit;
            if (index === end.length) {
              end += endUnit;
              pt.e += endUnit;
            }
          }
          if (startUnit !== endUnit) {
            startNum = _convertToUnit(target, prop, startValue, endUnit) || 0;
          }
          pt._pt = {
            _next: pt._pt,
            p: chunk || matchIndex === 1 ? chunk : ",",
            //note: SVG spec allows omission of comma/space when a negative sign is wedged between two numbers, like 2.5-5.3 instead of 2.5,-5.3 but when tweening, the negative value may switch to positive, so we insert the comma just in case.
            s: startNum,
            c: endNum - startNum,
            m: color && color < 4 || prop === "zIndex" ? Math.round : 0
          };
        }
      }
      pt.c = index < end.length ? end.substring(index, end.length) : "";
    } else {
      pt.r = prop === "display" && end === "none" ? _renderNonTweeningValueOnlyAtEnd : _renderNonTweeningValue;
    }
    _relExp.test(end) && (pt.e = 0);
    this._pt = pt;
    return pt;
  };
  var _keywordToPercent = {
    top: "0%",
    bottom: "100%",
    left: "0%",
    right: "100%",
    center: "50%"
  };
  var _convertKeywordsToPercentages = function _convertKeywordsToPercentages2(value) {
    var split = value.split(" "), x = split[0], y = split[1] || "50%";
    if (x === "top" || x === "bottom" || y === "left" || y === "right") {
      value = x;
      x = y;
      y = value;
    }
    split[0] = _keywordToPercent[x] || x;
    split[1] = _keywordToPercent[y] || y;
    return split.join(" ");
  };
  var _renderClearProps = function _renderClearProps2(ratio, data) {
    if (data.tween && data.tween._time === data.tween._dur) {
      var target = data.t, style = target.style, props = data.u, cache = target._gsap, prop, clearTransforms, i;
      if (props === "all" || props === true) {
        style.cssText = "";
        clearTransforms = 1;
      } else {
        props = props.split(",");
        i = props.length;
        while (--i > -1) {
          prop = props[i];
          if (_transformProps[prop]) {
            clearTransforms = 1;
            prop = prop === "transformOrigin" ? _transformOriginProp : _transformProp;
          }
          _removeProperty(target, prop);
        }
      }
      if (clearTransforms) {
        _removeProperty(target, _transformProp);
        if (cache) {
          cache.svg && target.removeAttribute("transform");
          style.scale = style.rotate = style.translate = "none";
          _parseTransform(target, 1);
          cache.uncache = 1;
          _removeIndependentTransforms(style);
        }
      }
    }
  };
  var _specialProps = {
    clearProps: function clearProps(plugin, target, property, endValue, tween) {
      if (tween.data !== "isFromStart") {
        var pt = plugin._pt = new PropTween(plugin._pt, target, property, 0, 0, _renderClearProps);
        pt.u = endValue;
        pt.pr = -10;
        pt.tween = tween;
        plugin._props.push(property);
        return 1;
      }
    }
    /* className feature (about 0.4kb gzipped).
    , className(plugin, target, property, endValue, tween) {
    	let _renderClassName = (ratio, data) => {
    			data.css.render(ratio, data.css);
    			if (!ratio || ratio === 1) {
    				let inline = data.rmv,
    					target = data.t,
    					p;
    				target.setAttribute("class", ratio ? data.e : data.b);
    				for (p in inline) {
    					_removeProperty(target, p);
    				}
    			}
    		},
    		_getAllStyles = (target) => {
    			let styles = {},
    				computed = getComputedStyle(target),
    				p;
    			for (p in computed) {
    				if (isNaN(p) && p !== "cssText" && p !== "length") {
    					styles[p] = computed[p];
    				}
    			}
    			_setDefaults(styles, _parseTransform(target, 1));
    			return styles;
    		},
    		startClassList = target.getAttribute("class"),
    		style = target.style,
    		cssText = style.cssText,
    		cache = target._gsap,
    		classPT = cache.classPT,
    		inlineToRemoveAtEnd = {},
    		data = {t:target, plugin:plugin, rmv:inlineToRemoveAtEnd, b:startClassList, e:(endValue.charAt(1) !== "=") ? endValue : startClassList.replace(new RegExp("(?:\\s|^)" + endValue.substr(2) + "(?![\\w-])"), "") + ((endValue.charAt(0) === "+") ? " " + endValue.substr(2) : "")},
    		changingVars = {},
    		startVars = _getAllStyles(target),
    		transformRelated = /(transform|perspective)/i,
    		endVars, p;
    	if (classPT) {
    		classPT.r(1, classPT.d);
    		_removeLinkedListItem(classPT.d.plugin, classPT, "_pt");
    	}
    	target.setAttribute("class", data.e);
    	endVars = _getAllStyles(target, true);
    	target.setAttribute("class", startClassList);
    	for (p in endVars) {
    		if (endVars[p] !== startVars[p] && !transformRelated.test(p)) {
    			changingVars[p] = endVars[p];
    			if (!style[p] && style[p] !== "0") {
    				inlineToRemoveAtEnd[p] = 1;
    			}
    		}
    	}
    	cache.classPT = plugin._pt = new PropTween(plugin._pt, target, "className", 0, 0, _renderClassName, data, 0, -11);
    	if (style.cssText !== cssText) { //only apply if things change. Otherwise, in cases like a background-image that's pulled dynamically, it could cause a refresh. See https://gsap.com/forums/topic/20368-possible-gsap-bug-switching-classnames-in-chrome/.
    		style.cssText = cssText; //we recorded cssText before we swapped classes and ran _getAllStyles() because in cases when a className tween is overwritten, we remove all the related tweening properties from that class change (otherwise class-specific stuff can't override properties we've directly set on the target's style object due to specificity).
    	}
    	_parseTransform(target, true); //to clear the caching of transforms
    	data.css = new gsap.plugins.css();
    	data.css.init(target, changingVars, tween);
    	plugin._props.push(...data.css._props);
    	return 1;
    }
    */
  };
  var _identity2DMatrix = [1, 0, 0, 1, 0, 0];
  var _rotationalProperties = {};
  var _isNullTransform = function _isNullTransform2(value) {
    return value === "matrix(1, 0, 0, 1, 0, 0)" || value === "none" || !value;
  };
  var _getComputedTransformMatrixAsArray = function _getComputedTransformMatrixAsArray2(target) {
    var matrixString = _getComputedProperty(target, _transformProp);
    return _isNullTransform(matrixString) ? _identity2DMatrix : matrixString.substr(7).match(_numExp).map(_round);
  };
  var _getMatrix = function _getMatrix2(target, force2D) {
    var cache = target._gsap || _getCache(target), style = target.style, matrix = _getComputedTransformMatrixAsArray(target), parent, nextSibling, temp, addedToDOM;
    if (cache.svg && target.getAttribute("transform")) {
      temp = target.transform.baseVal.consolidate().matrix;
      matrix = [temp.a, temp.b, temp.c, temp.d, temp.e, temp.f];
      return matrix.join(",") === "1,0,0,1,0,0" ? _identity2DMatrix : matrix;
    } else if (matrix === _identity2DMatrix && !target.offsetParent && target !== _docElement && !cache.svg) {
      temp = style.display;
      style.display = "block";
      parent = target.parentNode;
      if (!parent || !target.offsetParent && !target.getBoundingClientRect().width) {
        addedToDOM = 1;
        nextSibling = target.nextElementSibling;
        _docElement.appendChild(target);
      }
      matrix = _getComputedTransformMatrixAsArray(target);
      temp ? style.display = temp : _removeProperty(target, "display");
      if (addedToDOM) {
        nextSibling ? parent.insertBefore(target, nextSibling) : parent ? parent.appendChild(target) : _docElement.removeChild(target);
      }
    }
    return force2D && matrix.length > 6 ? [matrix[0], matrix[1], matrix[4], matrix[5], matrix[12], matrix[13]] : matrix;
  };
  var _applySVGOrigin = function _applySVGOrigin2(target, origin, originIsAbsolute, smooth, matrixArray, pluginToAddPropTweensTo) {
    var cache = target._gsap, matrix = matrixArray || _getMatrix(target, true), xOriginOld = cache.xOrigin || 0, yOriginOld = cache.yOrigin || 0, xOffsetOld = cache.xOffset || 0, yOffsetOld = cache.yOffset || 0, a = matrix[0], b = matrix[1], c = matrix[2], d = matrix[3], tx = matrix[4], ty = matrix[5], originSplit = origin.split(" "), xOrigin = parseFloat(originSplit[0]) || 0, yOrigin = parseFloat(originSplit[1]) || 0, bounds, determinant, x, y;
    if (!originIsAbsolute) {
      bounds = _getBBox(target);
      xOrigin = bounds.x + (~originSplit[0].indexOf("%") ? xOrigin / 100 * bounds.width : xOrigin);
      yOrigin = bounds.y + (~(originSplit[1] || originSplit[0]).indexOf("%") ? yOrigin / 100 * bounds.height : yOrigin);
    } else if (matrix !== _identity2DMatrix && (determinant = a * d - b * c)) {
      x = xOrigin * (d / determinant) + yOrigin * (-c / determinant) + (c * ty - d * tx) / determinant;
      y = xOrigin * (-b / determinant) + yOrigin * (a / determinant) - (a * ty - b * tx) / determinant;
      xOrigin = x;
      yOrigin = y;
    }
    if (smooth || smooth !== false && cache.smooth) {
      tx = xOrigin - xOriginOld;
      ty = yOrigin - yOriginOld;
      cache.xOffset = xOffsetOld + (tx * a + ty * c) - tx;
      cache.yOffset = yOffsetOld + (tx * b + ty * d) - ty;
    } else {
      cache.xOffset = cache.yOffset = 0;
    }
    cache.xOrigin = xOrigin;
    cache.yOrigin = yOrigin;
    cache.smooth = !!smooth;
    cache.origin = origin;
    cache.originIsAbsolute = !!originIsAbsolute;
    target.style[_transformOriginProp] = "0px 0px";
    if (pluginToAddPropTweensTo) {
      _addNonTweeningPT(pluginToAddPropTweensTo, cache, "xOrigin", xOriginOld, xOrigin);
      _addNonTweeningPT(pluginToAddPropTweensTo, cache, "yOrigin", yOriginOld, yOrigin);
      _addNonTweeningPT(pluginToAddPropTweensTo, cache, "xOffset", xOffsetOld, cache.xOffset);
      _addNonTweeningPT(pluginToAddPropTweensTo, cache, "yOffset", yOffsetOld, cache.yOffset);
    }
    target.setAttribute("data-svg-origin", xOrigin + " " + yOrigin);
  };
  var _parseTransform = function _parseTransform2(target, uncache) {
    var cache = target._gsap || new GSCache(target);
    if ("x" in cache && !uncache && !cache.uncache) {
      return cache;
    }
    var style = target.style, invertedScaleX = cache.scaleX < 0, px = "px", deg = "deg", cs = getComputedStyle(target), origin = _getComputedProperty(target, _transformOriginProp) || "0", x, y, z, scaleX, scaleY, rotation, rotationX, rotationY, skewX, skewY, perspective, xOrigin, yOrigin, matrix, angle, cos, sin, a, b, c, d, a12, a22, t1, t2, t3, a13, a23, a33, a42, a43, a32;
    x = y = z = rotation = rotationX = rotationY = skewX = skewY = perspective = 0;
    scaleX = scaleY = 1;
    cache.svg = !!(target.getCTM && _isSVG(target));
    if (cs.translate) {
      if (cs.translate !== "none" || cs.scale !== "none" || cs.rotate !== "none") {
        style[_transformProp] = (cs.translate !== "none" ? "translate3d(" + (cs.translate + " 0 0").split(" ").slice(0, 3).join(", ") + ") " : "") + (cs.rotate !== "none" ? "rotate(" + cs.rotate + ") " : "") + (cs.scale !== "none" ? "scale(" + cs.scale.split(" ").join(",") + ") " : "") + (cs[_transformProp] !== "none" ? cs[_transformProp] : "");
      }
      style.scale = style.rotate = style.translate = "none";
    }
    matrix = _getMatrix(target, cache.svg);
    if (cache.svg) {
      if (cache.uncache) {
        t2 = target.getBBox();
        origin = cache.xOrigin - t2.x + "px " + (cache.yOrigin - t2.y) + "px";
        t1 = "";
      } else {
        t1 = !uncache && target.getAttribute("data-svg-origin");
      }
      _applySVGOrigin(target, t1 || origin, !!t1 || cache.originIsAbsolute, cache.smooth !== false, matrix);
    }
    xOrigin = cache.xOrigin || 0;
    yOrigin = cache.yOrigin || 0;
    if (matrix !== _identity2DMatrix) {
      a = matrix[0];
      b = matrix[1];
      c = matrix[2];
      d = matrix[3];
      x = a12 = matrix[4];
      y = a22 = matrix[5];
      if (matrix.length === 6) {
        scaleX = Math.sqrt(a * a + b * b);
        scaleY = Math.sqrt(d * d + c * c);
        rotation = a || b ? _atan2(b, a) * _RAD2DEG : 0;
        skewX = c || d ? _atan2(c, d) * _RAD2DEG + rotation : 0;
        skewX && (scaleY *= Math.abs(Math.cos(skewX * _DEG2RAD)));
        if (cache.svg) {
          x -= xOrigin - (xOrigin * a + yOrigin * c);
          y -= yOrigin - (xOrigin * b + yOrigin * d);
        }
      } else {
        a32 = matrix[6];
        a42 = matrix[7];
        a13 = matrix[8];
        a23 = matrix[9];
        a33 = matrix[10];
        a43 = matrix[11];
        x = matrix[12];
        y = matrix[13];
        z = matrix[14];
        angle = _atan2(a32, a33);
        rotationX = angle * _RAD2DEG;
        if (angle) {
          cos = Math.cos(-angle);
          sin = Math.sin(-angle);
          t1 = a12 * cos + a13 * sin;
          t2 = a22 * cos + a23 * sin;
          t3 = a32 * cos + a33 * sin;
          a13 = a12 * -sin + a13 * cos;
          a23 = a22 * -sin + a23 * cos;
          a33 = a32 * -sin + a33 * cos;
          a43 = a42 * -sin + a43 * cos;
          a12 = t1;
          a22 = t2;
          a32 = t3;
        }
        angle = _atan2(-c, a33);
        rotationY = angle * _RAD2DEG;
        if (angle) {
          cos = Math.cos(-angle);
          sin = Math.sin(-angle);
          t1 = a * cos - a13 * sin;
          t2 = b * cos - a23 * sin;
          t3 = c * cos - a33 * sin;
          a43 = d * sin + a43 * cos;
          a = t1;
          b = t2;
          c = t3;
        }
        angle = _atan2(b, a);
        rotation = angle * _RAD2DEG;
        if (angle) {
          cos = Math.cos(angle);
          sin = Math.sin(angle);
          t1 = a * cos + b * sin;
          t2 = a12 * cos + a22 * sin;
          b = b * cos - a * sin;
          a22 = a22 * cos - a12 * sin;
          a = t1;
          a12 = t2;
        }
        if (rotationX && Math.abs(rotationX) + Math.abs(rotation) > 359.9) {
          rotationX = rotation = 0;
          rotationY = 180 - rotationY;
        }
        scaleX = _round(Math.sqrt(a * a + b * b + c * c));
        scaleY = _round(Math.sqrt(a22 * a22 + a32 * a32));
        angle = _atan2(a12, a22);
        skewX = Math.abs(angle) > 2e-4 ? angle * _RAD2DEG : 0;
        perspective = a43 ? 1 / (a43 < 0 ? -a43 : a43) : 0;
      }
      if (cache.svg) {
        t1 = target.getAttribute("transform");
        cache.forceCSS = target.setAttribute("transform", "") || !_isNullTransform(_getComputedProperty(target, _transformProp));
        t1 && target.setAttribute("transform", t1);
      }
    }
    if (Math.abs(skewX) > 90 && Math.abs(skewX) < 270) {
      if (invertedScaleX) {
        scaleX *= -1;
        skewX += rotation <= 0 ? 180 : -180;
        rotation += rotation <= 0 ? 180 : -180;
      } else {
        scaleY *= -1;
        skewX += skewX <= 0 ? 180 : -180;
      }
    }
    uncache = uncache || cache.uncache;
    cache.x = x - ((cache.xPercent = x && (!uncache && cache.xPercent || (Math.round(target.offsetWidth / 2) === Math.round(-x) ? -50 : 0))) ? target.offsetWidth * cache.xPercent / 100 : 0) + px;
    cache.y = y - ((cache.yPercent = y && (!uncache && cache.yPercent || (Math.round(target.offsetHeight / 2) === Math.round(-y) ? -50 : 0))) ? target.offsetHeight * cache.yPercent / 100 : 0) + px;
    cache.z = z + px;
    cache.scaleX = _round(scaleX);
    cache.scaleY = _round(scaleY);
    cache.rotation = _round(rotation) + deg;
    cache.rotationX = _round(rotationX) + deg;
    cache.rotationY = _round(rotationY) + deg;
    cache.skewX = skewX + deg;
    cache.skewY = skewY + deg;
    cache.transformPerspective = perspective + px;
    if (cache.zOrigin = parseFloat(origin.split(" ")[2]) || !uncache && cache.zOrigin || 0) {
      style[_transformOriginProp] = _firstTwoOnly(origin);
    }
    cache.xOffset = cache.yOffset = 0;
    cache.force3D = _config.force3D;
    cache.renderTransform = cache.svg ? _renderSVGTransforms : _supports3D ? _renderCSSTransforms : _renderNon3DTransforms;
    cache.uncache = 0;
    return cache;
  };
  var _firstTwoOnly = function _firstTwoOnly2(value) {
    return (value = value.split(" "))[0] + " " + value[1];
  };
  var _addPxTranslate = function _addPxTranslate2(target, start, value) {
    var unit = getUnit(start);
    return _round(parseFloat(start) + parseFloat(_convertToUnit(target, "x", value + "px", unit))) + unit;
  };
  var _renderNon3DTransforms = function _renderNon3DTransforms2(ratio, cache) {
    cache.z = "0px";
    cache.rotationY = cache.rotationX = "0deg";
    cache.force3D = 0;
    _renderCSSTransforms(ratio, cache);
  };
  var _zeroDeg = "0deg";
  var _zeroPx = "0px";
  var _endParenthesis = ") ";
  var _renderCSSTransforms = function _renderCSSTransforms2(ratio, cache) {
    var _ref = cache || this, xPercent = _ref.xPercent, yPercent = _ref.yPercent, x = _ref.x, y = _ref.y, z = _ref.z, rotation = _ref.rotation, rotationY = _ref.rotationY, rotationX = _ref.rotationX, skewX = _ref.skewX, skewY = _ref.skewY, scaleX = _ref.scaleX, scaleY = _ref.scaleY, transformPerspective = _ref.transformPerspective, force3D = _ref.force3D, target = _ref.target, zOrigin = _ref.zOrigin, transforms = "", use3D = force3D === "auto" && ratio && ratio !== 1 || force3D === true;
    if (zOrigin && (rotationX !== _zeroDeg || rotationY !== _zeroDeg)) {
      var angle = parseFloat(rotationY) * _DEG2RAD, a13 = Math.sin(angle), a33 = Math.cos(angle), cos;
      angle = parseFloat(rotationX) * _DEG2RAD;
      cos = Math.cos(angle);
      x = _addPxTranslate(target, x, a13 * cos * -zOrigin);
      y = _addPxTranslate(target, y, -Math.sin(angle) * -zOrigin);
      z = _addPxTranslate(target, z, a33 * cos * -zOrigin + zOrigin);
    }
    if (transformPerspective !== _zeroPx) {
      transforms += "perspective(" + transformPerspective + _endParenthesis;
    }
    if (xPercent || yPercent) {
      transforms += "translate(" + xPercent + "%, " + yPercent + "%) ";
    }
    if (use3D || x !== _zeroPx || y !== _zeroPx || z !== _zeroPx) {
      transforms += z !== _zeroPx || use3D ? "translate3d(" + x + ", " + y + ", " + z + ") " : "translate(" + x + ", " + y + _endParenthesis;
    }
    if (rotation !== _zeroDeg) {
      transforms += "rotate(" + rotation + _endParenthesis;
    }
    if (rotationY !== _zeroDeg) {
      transforms += "rotateY(" + rotationY + _endParenthesis;
    }
    if (rotationX !== _zeroDeg) {
      transforms += "rotateX(" + rotationX + _endParenthesis;
    }
    if (skewX !== _zeroDeg || skewY !== _zeroDeg) {
      transforms += "skew(" + skewX + ", " + skewY + _endParenthesis;
    }
    if (scaleX !== 1 || scaleY !== 1) {
      transforms += "scale(" + scaleX + ", " + scaleY + _endParenthesis;
    }
    target.style[_transformProp] = transforms || "translate(0, 0)";
  };
  var _renderSVGTransforms = function _renderSVGTransforms2(ratio, cache) {
    var _ref2 = cache || this, xPercent = _ref2.xPercent, yPercent = _ref2.yPercent, x = _ref2.x, y = _ref2.y, rotation = _ref2.rotation, skewX = _ref2.skewX, skewY = _ref2.skewY, scaleX = _ref2.scaleX, scaleY = _ref2.scaleY, target = _ref2.target, xOrigin = _ref2.xOrigin, yOrigin = _ref2.yOrigin, xOffset = _ref2.xOffset, yOffset = _ref2.yOffset, forceCSS = _ref2.forceCSS, tx = parseFloat(x), ty = parseFloat(y), a11, a21, a12, a22, temp;
    rotation = parseFloat(rotation);
    skewX = parseFloat(skewX);
    skewY = parseFloat(skewY);
    if (skewY) {
      skewY = parseFloat(skewY);
      skewX += skewY;
      rotation += skewY;
    }
    if (rotation || skewX) {
      rotation *= _DEG2RAD;
      skewX *= _DEG2RAD;
      a11 = Math.cos(rotation) * scaleX;
      a21 = Math.sin(rotation) * scaleX;
      a12 = Math.sin(rotation - skewX) * -scaleY;
      a22 = Math.cos(rotation - skewX) * scaleY;
      if (skewX) {
        skewY *= _DEG2RAD;
        temp = Math.tan(skewX - skewY);
        temp = Math.sqrt(1 + temp * temp);
        a12 *= temp;
        a22 *= temp;
        if (skewY) {
          temp = Math.tan(skewY);
          temp = Math.sqrt(1 + temp * temp);
          a11 *= temp;
          a21 *= temp;
        }
      }
      a11 = _round(a11);
      a21 = _round(a21);
      a12 = _round(a12);
      a22 = _round(a22);
    } else {
      a11 = scaleX;
      a22 = scaleY;
      a21 = a12 = 0;
    }
    if (tx && !~(x + "").indexOf("px") || ty && !~(y + "").indexOf("px")) {
      tx = _convertToUnit(target, "x", x, "px");
      ty = _convertToUnit(target, "y", y, "px");
    }
    if (xOrigin || yOrigin || xOffset || yOffset) {
      tx = _round(tx + xOrigin - (xOrigin * a11 + yOrigin * a12) + xOffset);
      ty = _round(ty + yOrigin - (xOrigin * a21 + yOrigin * a22) + yOffset);
    }
    if (xPercent || yPercent) {
      temp = target.getBBox();
      tx = _round(tx + xPercent / 100 * temp.width);
      ty = _round(ty + yPercent / 100 * temp.height);
    }
    temp = "matrix(" + a11 + "," + a21 + "," + a12 + "," + a22 + "," + tx + "," + ty + ")";
    target.setAttribute("transform", temp);
    forceCSS && (target.style[_transformProp] = temp);
  };
  var _addRotationalPropTween = function _addRotationalPropTween2(plugin, target, property, startNum, endValue) {
    var cap = 360, isString = _isString(endValue), endNum = parseFloat(endValue) * (isString && ~endValue.indexOf("rad") ? _RAD2DEG : 1), change = endNum - startNum, finalValue = startNum + change + "deg", direction, pt;
    if (isString) {
      direction = endValue.split("_")[1];
      if (direction === "short") {
        change %= cap;
        if (change !== change % (cap / 2)) {
          change += change < 0 ? cap : -cap;
        }
      }
      if (direction === "cw" && change < 0) {
        change = (change + cap * _bigNum2) % cap - ~~(change / cap) * cap;
      } else if (direction === "ccw" && change > 0) {
        change = (change - cap * _bigNum2) % cap - ~~(change / cap) * cap;
      }
    }
    plugin._pt = pt = new PropTween(plugin._pt, target, property, startNum, change, _renderPropWithEnd);
    pt.e = finalValue;
    pt.u = "deg";
    plugin._props.push(property);
    return pt;
  };
  var _assign = function _assign2(target, source) {
    for (var p in source) {
      target[p] = source[p];
    }
    return target;
  };
  var _addRawTransformPTs = function _addRawTransformPTs2(plugin, transforms, target) {
    var startCache = _assign({}, target._gsap), exclude = "perspective,force3D,transformOrigin,svgOrigin", style = target.style, endCache, p, startValue, endValue, startNum, endNum, startUnit, endUnit;
    if (startCache.svg) {
      startValue = target.getAttribute("transform");
      target.setAttribute("transform", "");
      style[_transformProp] = transforms;
      endCache = _parseTransform(target, 1);
      _removeProperty(target, _transformProp);
      target.setAttribute("transform", startValue);
    } else {
      startValue = getComputedStyle(target)[_transformProp];
      style[_transformProp] = transforms;
      endCache = _parseTransform(target, 1);
      style[_transformProp] = startValue;
    }
    for (p in _transformProps) {
      startValue = startCache[p];
      endValue = endCache[p];
      if (startValue !== endValue && exclude.indexOf(p) < 0) {
        startUnit = getUnit(startValue);
        endUnit = getUnit(endValue);
        startNum = startUnit !== endUnit ? _convertToUnit(target, p, startValue, endUnit) : parseFloat(startValue);
        endNum = parseFloat(endValue);
        plugin._pt = new PropTween(plugin._pt, endCache, p, startNum, endNum - startNum, _renderCSSProp);
        plugin._pt.u = endUnit || 0;
        plugin._props.push(p);
      }
    }
    _assign(endCache, startCache);
  };
  _forEachName("padding,margin,Width,Radius", function(name, index) {
    var t = "Top", r = "Right", b = "Bottom", l = "Left", props = (index < 3 ? [t, r, b, l] : [t + l, t + r, b + r, b + l]).map(function(side) {
      return index < 2 ? name + side : "border" + side + name;
    });
    _specialProps[index > 1 ? "border" + name : name] = function(plugin, target, property, endValue, tween) {
      var a, vars;
      if (arguments.length < 4) {
        a = props.map(function(prop) {
          return _get(plugin, prop, property);
        });
        vars = a.join(" ");
        return vars.split(a[0]).length === 5 ? a[0] : vars;
      }
      a = (endValue + "").split(" ");
      vars = {};
      props.forEach(function(prop, i) {
        return vars[prop] = a[i] = a[i] || a[(i - 1) / 2 | 0];
      });
      plugin.init(target, vars, tween);
    };
  });
  var CSSPlugin = {
    name: "css",
    register: _initCore,
    targetTest: function targetTest(target) {
      return target.style && target.nodeType;
    },
    init: function init3(target, vars, tween, index, targets) {
      var props = this._props, style = target.style, startAt = tween.vars.startAt, startValue, endValue, endNum, startNum, type, specialProp, p, startUnit, endUnit, relative, isTransformRelated, transformPropTween, cache, smooth, hasPriority, inlineProps, finalTransformValue;
      _pluginInitted || _initCore();
      this.styles = this.styles || _getStyleSaver(target);
      inlineProps = this.styles.props;
      this.tween = tween;
      for (p in vars) {
        if (p === "autoRound") {
          continue;
        }
        endValue = vars[p];
        if (_plugins[p] && _checkPlugin(p, vars, tween, index, target, targets)) {
          continue;
        }
        type = typeof endValue;
        specialProp = _specialProps[p];
        if (type === "function") {
          endValue = endValue.call(tween, index, target, targets);
          type = typeof endValue;
        }
        if (type === "string" && ~endValue.indexOf("random(")) {
          endValue = _replaceRandom(endValue);
        }
        if (specialProp) {
          specialProp(this, target, p, endValue, tween) && (hasPriority = 1);
        } else if (p.substr(0, 2) === "--") {
          startValue = (getComputedStyle(target).getPropertyValue(p) + "").trim();
          endValue += "";
          _colorExp.lastIndex = 0;
          if (!_colorExp.test(startValue)) {
            startUnit = getUnit(startValue);
            endUnit = getUnit(endValue);
            endUnit ? startUnit !== endUnit && (startValue = _convertToUnit(target, p, startValue, endUnit) + endUnit) : startUnit && (endValue += startUnit);
          }
          this.add(style, "setProperty", startValue, endValue, index, targets, 0, 0, p);
          props.push(p);
          inlineProps.push(p, 0, style[p]);
        } else if (type !== "undefined") {
          if (startAt && p in startAt) {
            startValue = typeof startAt[p] === "function" ? startAt[p].call(tween, index, target, targets) : startAt[p];
            _isString(startValue) && ~startValue.indexOf("random(") && (startValue = _replaceRandom(startValue));
            getUnit(startValue + "") || startValue === "auto" || (startValue += _config.units[p] || getUnit(_get(target, p)) || "");
            (startValue + "").charAt(1) === "=" && (startValue = _get(target, p));
          } else {
            startValue = _get(target, p);
          }
          startNum = parseFloat(startValue);
          relative = type === "string" && endValue.charAt(1) === "=" && endValue.substr(0, 2);
          relative && (endValue = endValue.substr(2));
          endNum = parseFloat(endValue);
          if (p in _propertyAliases) {
            if (p === "autoAlpha") {
              if (startNum === 1 && _get(target, "visibility") === "hidden" && endNum) {
                startNum = 0;
              }
              inlineProps.push("visibility", 0, style.visibility);
              _addNonTweeningPT(this, style, "visibility", startNum ? "inherit" : "hidden", endNum ? "inherit" : "hidden", !endNum);
            }
            if (p !== "scale" && p !== "transform") {
              p = _propertyAliases[p];
              ~p.indexOf(",") && (p = p.split(",")[0]);
            }
          }
          isTransformRelated = p in _transformProps;
          if (isTransformRelated) {
            this.styles.save(p);
            finalTransformValue = endValue;
            if (type === "string" && endValue.substring(0, 6) === "var(--") {
              endValue = _getComputedProperty(target, endValue.substring(4, endValue.indexOf(")")));
              if (endValue.substring(0, 5) === "calc(") {
                var origPerspective = target.style.perspective;
                target.style.perspective = endValue;
                endValue = _getComputedProperty(target, "perspective");
                origPerspective ? target.style.perspective = origPerspective : _removeProperty(target, "perspective");
              }
              endNum = parseFloat(endValue);
            }
            if (!transformPropTween) {
              cache = target._gsap;
              cache.renderTransform && !vars.parseTransform || _parseTransform(target, vars.parseTransform);
              smooth = vars.smoothOrigin !== false && cache.smooth;
              transformPropTween = this._pt = new PropTween(this._pt, style, _transformProp, 0, 1, cache.renderTransform, cache, 0, -1);
              transformPropTween.dep = 1;
            }
            if (p === "scale") {
              this._pt = new PropTween(this._pt, cache, "scaleY", cache.scaleY, (relative ? _parseRelative(cache.scaleY, relative + endNum) : endNum) - cache.scaleY || 0, _renderCSSProp);
              this._pt.u = 0;
              props.push("scaleY", p);
              p += "X";
            } else if (p === "transformOrigin") {
              inlineProps.push(_transformOriginProp, 0, style[_transformOriginProp]);
              endValue = _convertKeywordsToPercentages(endValue);
              if (cache.svg) {
                _applySVGOrigin(target, endValue, 0, smooth, 0, this);
              } else {
                endUnit = parseFloat(endValue.split(" ")[2]) || 0;
                endUnit !== cache.zOrigin && _addNonTweeningPT(this, cache, "zOrigin", cache.zOrigin, endUnit);
                _addNonTweeningPT(this, style, p, _firstTwoOnly(startValue), _firstTwoOnly(endValue));
              }
              continue;
            } else if (p === "svgOrigin") {
              _applySVGOrigin(target, endValue, 1, smooth, 0, this);
              continue;
            } else if (p in _rotationalProperties) {
              _addRotationalPropTween(this, cache, p, startNum, relative ? _parseRelative(startNum, relative + endValue) : endValue);
              continue;
            } else if (p === "smoothOrigin") {
              _addNonTweeningPT(this, cache, "smooth", cache.smooth, endValue);
              continue;
            } else if (p === "force3D") {
              cache[p] = endValue;
              continue;
            } else if (p === "transform") {
              _addRawTransformPTs(this, endValue, target);
              continue;
            }
          } else if (!(p in style)) {
            p = _checkPropPrefix(p) || p;
          }
          if (isTransformRelated || (endNum || endNum === 0) && (startNum || startNum === 0) && !_complexExp.test(endValue) && p in style) {
            startUnit = (startValue + "").substr((startNum + "").length);
            endNum || (endNum = 0);
            endUnit = getUnit(endValue) || (p in _config.units ? _config.units[p] : startUnit);
            startUnit !== endUnit && (startNum = _convertToUnit(target, p, startValue, endUnit));
            this._pt = new PropTween(this._pt, isTransformRelated ? cache : style, p, startNum, (relative ? _parseRelative(startNum, relative + endNum) : endNum) - startNum, !isTransformRelated && (endUnit === "px" || p === "zIndex") && vars.autoRound !== false ? _renderRoundedCSSProp : _renderCSSProp);
            this._pt.u = endUnit || 0;
            if (isTransformRelated && finalTransformValue !== endValue) {
              this._pt.b = startValue;
              this._pt.e = finalTransformValue;
              this._pt.r = _renderCSSPropWithBeginningAndEnd;
            } else if (startUnit !== endUnit && endUnit !== "%") {
              this._pt.b = startValue;
              this._pt.r = _renderCSSPropWithBeginning;
            }
          } else if (!(p in style)) {
            if (p in target) {
              this.add(target, p, startValue || target[p], relative ? relative + endValue : endValue, index, targets);
            } else if (p !== "parseTransform") {
              _missingPlugin(p, endValue);
              continue;
            }
          } else {
            _tweenComplexCSSString.call(this, target, p, startValue, relative ? relative + endValue : endValue);
          }
          isTransformRelated || (p in style ? inlineProps.push(p, 0, style[p]) : typeof target[p] === "function" ? inlineProps.push(p, 2, target[p]()) : inlineProps.push(p, 1, startValue || target[p]));
          props.push(p);
        }
      }
      hasPriority && _sortPropTweensByPriority(this);
    },
    render: function render2(ratio, data) {
      if (data.tween._time || !_reverting2()) {
        var pt = data._pt;
        while (pt) {
          pt.r(ratio, pt.d);
          pt = pt._next;
        }
      } else {
        data.styles.revert();
      }
    },
    get: _get,
    aliases: _propertyAliases,
    getSetter: function getSetter(target, property, plugin) {
      var p = _propertyAliases[property];
      p && p.indexOf(",") < 0 && (property = p);
      return property in _transformProps && property !== _transformOriginProp && (target._gsap.x || _get(target, "x")) ? plugin && _recentSetterPlugin === plugin ? property === "scale" ? _setterScale : _setterTransform : (_recentSetterPlugin = plugin || {}) && (property === "scale" ? _setterScaleWithRender : _setterTransformWithRender) : target.style && !_isUndefined(target.style[property]) ? _setterCSSStyle : ~property.indexOf("-") ? _setterCSSProp : _getSetter(target, property);
    },
    core: {
      _removeProperty,
      _getMatrix
    }
  };
  gsap.utils.checkPrefix = _checkPropPrefix;
  gsap.core.getStyleSaver = _getStyleSaver;
  (function(positionAndScale, rotation, others, aliases) {
    var all = _forEachName(positionAndScale + "," + rotation + "," + others, function(name) {
      _transformProps[name] = 1;
    });
    _forEachName(rotation, function(name) {
      _config.units[name] = "deg";
      _rotationalProperties[name] = 1;
    });
    _propertyAliases[all[13]] = positionAndScale + "," + rotation;
    _forEachName(aliases, function(name) {
      var split = name.split(":");
      _propertyAliases[split[1]] = all[split[0]];
    });
  })("x,y,z,scale,scaleX,scaleY,xPercent,yPercent", "rotation,rotationX,rotationY,skewX,skewY", "transform,transformOrigin,svgOrigin,force3D,smoothOrigin,transformPerspective", "0:translateX,1:translateY,2:translateZ,8:rotate,8:rotationZ,8:rotateZ,9:rotateX,10:rotateY");
  _forEachName("x,y,z,top,right,bottom,left,width,height,fontSize,padding,margin,perspective", function(name) {
    _config.units[name] = "px";
  });
  gsap.registerPlugin(CSSPlugin);

  // ../home/sandbox/node_modules/gsap/index.js
  var gsapWithCSS = gsap.registerPlugin(CSSPlugin) || gsap;
  var TweenMaxWithCSS = gsapWithCSS.core.Tween;

  // ../opt/pillowfort/web-kit/platform.ts
  var HOST_STORAGE_TIMEOUT_MS = 2e3;
  var timedOutStorages = /* @__PURE__ */ new WeakSet();
  function getPillowfort() {
    return globalThis.pillowfort;
  }
  function callHostStorage(storage, fn) {
    if (timedOutStorages.has(storage)) {
      return Promise.reject(new Error("Host storage timed out"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        timedOutStorages.add(storage);
        console.warn(
          "[web-kit] host storage timed out; falling back to localStorage for this session."
        );
        reject(new Error("Host storage timed out"));
      }, HOST_STORAGE_TIMEOUT_MS);
      Promise.resolve().then(fn).then(
        (value) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      );
    });
  }
  function readLocalStorage(key, defaultValue) {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      if (raw === null || raw === void 0) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  }
  function writeLocalStorage(key, value) {
    try {
      if (value === void 0) {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      const serialized = JSON.stringify(value);
      if (serialized !== void 0) {
        globalThis.localStorage?.setItem(key, serialized);
      }
    } catch {
    }
  }
  async function loadState(key, defaultValue) {
    const storage = getPillowfort()?.storage;
    if (storage?.get) {
      try {
        const value = await callHostStorage(
          storage,
          () => storage.get(key, defaultValue)
        );
        return value === null || value === void 0 ? defaultValue : value;
      } catch {
      }
    }
    return readLocalStorage(key, defaultValue);
  }
  async function saveState(key, value) {
    const storage = getPillowfort()?.storage;
    if (storage?.set) {
      try {
        return await callHostStorage(storage, () => storage.set(key, value));
      } catch {
      }
    }
    writeLocalStorage(key, value);
    return value;
  }
  function mirrorAutoSaveToLocalStorage(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      writeLocalStorage(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      for (const [k, v] of Object.entries(data)) {
        if (v !== void 0) writeLocalStorage(k, v);
      }
    }
  }
  async function persistAutoSaveResult(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      await saveState(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      await Promise.all(
        Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
      );
    }
  }
  function registerAutoSave(callback, options = {}) {
    const storage = getPillowfort()?.storage;
    if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
      return storage.onAutoSave(async (reason) => {
        const data = await callback(reason);
        if (timedOutStorages.has(storage)) {
          await persistAutoSaveResult(data, options);
          return void 0;
        }
        mirrorAutoSaveToLocalStorage(data, options);
        return data;
      }, options);
    }
    let disposed = false;
    const run = async (reason) => {
      if (disposed) return;
      try {
        const data = await callback(reason);
        await persistAutoSaveResult(data, options);
      } catch (error) {
        console.error("[web-kit] auto-save:", error);
      }
    };
    const abort = new AbortController();
    const listenerOpts = { signal: abort.signal };
    const doc = globalThis.document;
    const win = globalThis.window;
    doc?.addEventListener(
      "visibilitychange",
      () => {
        if (doc?.visibilityState === "hidden") void run("visibilitychange");
      },
      listenerOpts
    );
    win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
    const rawInterval = options.intervalMs ?? 1e4;
    let timer = null;
    if (Number.isFinite(rawInterval) && rawInterval > 0) {
      const clampedMs = Math.max(1e3, rawInterval);
      timer = setInterval(() => void run("interval"), clampedMs);
    }
    return () => {
      disposed = true;
      abort.abort();
      if (timer !== null) clearInterval(timer);
    };
  }

  // ../opt/pillowfort/web-kit/audio.ts
  function clamp01(v) {
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
  }
  async function readSavedMute(key) {
    const val = await loadState(key, null);
    return typeof val === "boolean" ? val : null;
  }
  function writeSavedMute(key, muted) {
    void saveState(key, muted);
  }
  function createAudio(options = {}) {
    let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
    let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
    let muted = Boolean(options.muted ?? false);
    const muteStorageKey = options.muteStorageKey;
    const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
    const now = options.now ?? (() => performance.now());
    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let sfxGain = null;
    let disposed = false;
    let muteExplicitlySet = false;
    const rawBytes = /* @__PURE__ */ new Map();
    const decoded = /* @__PURE__ */ new Map();
    const pendingLoads = /* @__PURE__ */ new Map();
    const registeredKeys = /* @__PURE__ */ new Set();
    const pendingDecodes = /* @__PURE__ */ new Map();
    const lastSfxAt = /* @__PURE__ */ new Map();
    let currentBgm = null;
    let pendingBgm = null;
    let loadingBgmKey = null;
    let bgmGeneration = 0;
    if (muteStorageKey) {
      void readSavedMute(muteStorageKey).then((saved) => {
        if (!disposed && !muteExplicitlySet && saved !== null) {
          muted = saved;
          syncGains();
        }
      });
    }
    function syncGains() {
      if (masterGain) masterGain.gain.value = muted ? 0 : 1;
      if (bgmGain) bgmGain.gain.value = bgmVolume;
      if (sfxGain) sfxGain.gain.value = sfxVolume;
    }
    function ensureContext() {
      if (disposed) return null;
      if (ctx) return ctx;
      const ctor = options.createContext ?? (() => {
        const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioCtx) throw new Error("AudioContext unavailable");
        return new AudioCtx();
      });
      try {
        ctx = ctor();
        masterGain = ctx.createGain();
        bgmGain = ctx.createGain();
        sfxGain = ctx.createGain();
        bgmGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx.destination);
        syncGains();
        return ctx;
      } catch {
        ctx = null;
        return null;
      }
    }
    async function fetchBytes(url) {
      try {
        const res = await fetch(String(url));
        if (!res.ok) return null;
        return await res.arrayBuffer();
      } catch {
        return null;
      }
    }
    async function resolveBuffer(keyOrUrl) {
      if (disposed) return null;
      const cached = decoded.get(keyOrUrl);
      if (cached) return cached;
      const inflight = pendingDecodes.get(keyOrUrl);
      if (inflight) return inflight;
      const task = (async () => {
        try {
          const pendingLoad = pendingLoads.get(keyOrUrl);
          if (pendingLoad) {
            await pendingLoad;
            if (disposed) return null;
            const afterLoad = decoded.get(keyOrUrl);
            if (afterLoad) return afterLoad;
          }
          const audioCtx = ensureContext();
          if (!audioCtx) return null;
          let bytes = rawBytes.get(keyOrUrl);
          if (!bytes) {
            if (registeredKeys.has(keyOrUrl)) return null;
            const fetched = await fetchBytes(keyOrUrl);
            if (!fetched || disposed) return null;
            bytes = fetched;
          }
          const buf = await audioCtx.decodeAudioData(bytes.slice(0));
          if (disposed) return null;
          rawBytes.delete(keyOrUrl);
          decoded.set(keyOrUrl, buf);
          return buf;
        } catch {
          rawBytes.delete(keyOrUrl);
          return null;
        } finally {
          pendingDecodes.delete(keyOrUrl);
        }
      })();
      pendingDecodes.set(keyOrUrl, task);
      return task;
    }
    function stopBgm(fadeMs = 0) {
      bgmGeneration++;
      pendingBgm = null;
      loadingBgmKey = null;
      if (!currentBgm) return;
      const active = currentBgm;
      currentBgm = null;
      try {
        if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          active.gain.gain.cancelScheduledValues?.(t);
          active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
          active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
          active.source.stop(t + fadeMs / 1e3);
        } else {
          active.source.stop();
        }
      } catch {
      }
    }
    function startBgmNow(key, opts, gen) {
      loadingBgmKey = key;
      void resolveBuffer(key).then((buffer) => {
        if (gen === bgmGeneration && loadingBgmKey === key) {
          loadingBgmKey = null;
        }
        if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
          return;
        }
        if (ctx.state === "suspended") {
          pendingBgm = { key, opts };
          return;
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        const targetVol = clamp01(opts.volume ?? 1);
        source.buffer = buffer;
        source.loop = opts.loop ?? true;
        source.connect(gain);
        gain.connect(bgmGain);
        const fadeMs = Math.max(0, opts.fadeMs ?? 0);
        if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          gain.gain.setValueAtTime?.(0, t);
          gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
        } else {
          gain.gain.value = targetVol;
        }
        source.onended = () => {
          if (currentBgm?.source === source) {
            currentBgm = null;
          }
        };
        source.start();
        currentBgm = { key, source, gain };
      });
    }
    function playBgm(keyOrUrl, opts = {}) {
      if (disposed) return;
      if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
      stopBgm(opts.fadeMs ?? 0);
      const gen = ++bgmGeneration;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended") {
        pendingBgm = { key: keyOrUrl, opts };
        return;
      }
      startBgmNow(keyOrUrl, opts, gen);
    }
    async function unlock() {
      if (disposed) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch {
          return;
        }
      }
      if (audioCtx.state === "running") {
        abort.abort();
        if (pendingBgm && !disposed) {
          const { key, opts } = pendingBgm;
          pendingBgm = null;
          startBgmNow(key, opts, bgmGeneration);
        }
      }
    }
    const abort = new AbortController();
    const win = globalThis.window;
    if (win?.addEventListener) {
      const onGesture = () => {
        void unlock();
      };
      win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
      win.addEventListener("keydown", onGesture, { signal: abort.signal });
    }
    return {
      get context() {
        return ctx;
      },
      get bgmGain() {
        return bgmGain;
      },
      get sfxGain() {
        return sfxGain;
      },
      unlock,
      async load(tracks) {
        if (disposed) return { loaded: [], failed: Object.keys(tracks) };
        const loaded = [];
        const failed = [];
        await Promise.all(
          Object.entries(tracks).map(([key, url]) => {
            registeredKeys.add(key);
            const task = (async () => {
              const bytes = await fetchBytes(url);
              if (!bytes || disposed) {
                failed.push(key);
                return;
              }
              if (ctx) {
                try {
                  const buf = await ctx.decodeAudioData(bytes.slice(0));
                  if (disposed) {
                    failed.push(key);
                    return;
                  }
                  decoded.set(key, buf);
                  loaded.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded.push(key);
            })();
            const tracked = task.finally(() => {
              if (pendingLoads.get(key) === tracked) {
                pendingLoads.delete(key);
              }
            });
            pendingLoads.set(key, tracked);
            return tracked;
          })
        );
        return { loaded, failed };
      },
      playBgm,
      stopBgm,
      playSfx(keyOrUrl, opts = {}) {
        if (disposed || muted) return;
        const audioCtx = ensureContext();
        if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
        const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
        const t = now();
        const prev = lastSfxAt.get(keyOrUrl);
        if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
        lastSfxAt.set(keyOrUrl, t);
        void resolveBuffer(keyOrUrl).then((buffer) => {
          if (disposed || muted || !buffer || !ctx || !sfxGain) return;
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          const baseRate = opts.rate ?? 1;
          const jitter = opts.jitter ?? 0;
          if (source.playbackRate) {
            source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
          }
          gain.gain.value = clamp01(opts.volume ?? 1);
          source.connect(gain);
          gain.connect(sfxGain);
          source.start();
        });
      },
      setMuted(next) {
        muteExplicitlySet = true;
        muted = Boolean(next);
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      },
      toggleMute() {
        muteExplicitlySet = true;
        muted = !muted;
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
        return muted;
      },
      isMuted: () => muted,
      setBgmVolume(volume) {
        bgmVolume = clamp01(volume);
        syncGains();
      },
      setSfxVolume(volume) {
        sfxVolume = clamp01(volume);
        syncGains();
      },
      dispose() {
        disposed = true;
        stopBgm();
        abort.abort();
        const toClose = ctx;
        ctx = null;
        masterGain = null;
        bgmGain = null;
        sfxGain = null;
        void toClose?.close?.().catch(() => {
        });
      }
    };
  }

  // src/audio.ts
  var SFX_TRACKS = {
    bgm: "assets/audio/newsroom_bgm.mp3",
    pickup: "assets/audio/sfx_paper_pickup.wav",
    folder: "assets/audio/sfx_folder_snap.wav",
    discard: "assets/audio/sfx_discard.wav",
    stamp: "assets/audio/sfx_stamp.wav",
    tool: "assets/audio/sfx_tool_toggle.wav",
    badge: "assets/audio/sfx_badge.wav",
    tick: "assets/audio/sfx_tick.wav",
    error: "assets/audio/sfx_error.wav",
    complete: "assets/audio/sfx_complete.wav"
  };
  var DeskAudio = class {
    audio;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "signal_briefing_desk_muted",
        defaultSfxMinGapMs: 45
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.audio.load(SFX_TRACKS).then(() => {
          this.loaded = true;
          if (!this.bgmStarted && !this.audio.isMuted()) {
            this.bgmStarted = true;
            this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
          }
        }).catch(() => {
        });
      } else if (this.loaded && !this.bgmStarted && !this.audio.isMuted()) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 400 });
      }
    }
    play(key, opts) {
      if (!this.loaded || this.audio.isMuted()) return;
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.78,
        jitter: opts?.jitter ?? 0.04
      });
    }
    toggleMute() {
      const nextMuted = this.audio.toggleMute();
      if (!nextMuted && this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 300 });
      }
      return nextMuted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/canvas.ts
  var DeskCanvas = class {
    canvas;
    ctx;
    bgImg;
    bgReady = false;
    width = 1280;
    height = 720;
    dpr = 1;
    elapsed = 0;
    particles = [];
    motes = [];
    resizeHandler;
    constructor(canvas) {
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context");
      }
      this.ctx = ctx;
      this.bgImg = new Image();
      this.bgImg.onload = () => {
        this.bgReady = true;
      };
      this.bgImg.src = "assets/backgrounds/editorial_desk.png";
      for (let i = 0; i < 24; i++) {
        this.motes.push({
          x: Math.random(),
          y: Math.random(),
          vx: (Math.random() - 0.5) * 8e-3,
          vy: -3e-3 - Math.random() * 6e-3,
          r: 1.2 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.resizeHandler = () => this.resize();
      window.addEventListener("resize", this.resizeHandler);
      this.resize();
    }
    resize() {
      this.width = Math.max(1, window.innerWidth);
      this.height = Math.max(1, window.innerHeight);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    spawnBurst(clientX, clientY, kind) {
      const count = kind === "confetti" ? 36 : kind === "stamp" ? 18 : 12;
      const palettes = {
        stamp: ["#c82333", "#9e1c28", "#e55353", "#f5c2c7"],
        folder: ["#d4a438", "#f2cf75", "#2c6e63", "#f7f1e1"],
        discard: ["#94a3b8", "#cbd5e1", "#64748b"],
        confetti: ["#d4a438", "#2c6e63", "#1f4e79", "#c82333", "#f8fafc"]
      };
      const colors = palettes[kind];
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.5;
        const speed = kind === "confetti" ? 120 + Math.random() * 240 : kind === "stamp" ? 50 + Math.random() * 140 : 40 + Math.random() * 110;
        this.particles.push({
          x: clientX,
          y: clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (kind === "confetti" ? 90 : 20),
          size: kind === "confetti" ? 5 + Math.random() * 5 : 3 + Math.random() * 4,
          alpha: 1,
          life: 0,
          maxLife: kind === "confetti" ? 1.1 + Math.random() * 0.5 : 0.45 + Math.random() * 0.25,
          color: colors[i % colors.length],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 8,
          shape: kind === "confetti" || kind === "folder" ? "rect" : "circle"
        });
      }
    }
    step(dt) {
      const clamped = Math.min(Math.max(dt, 0), 0.1);
      this.elapsed += clamped;
      for (const m of this.motes) {
        m.x += m.vx * clamped;
        m.y += m.vy * clamped;
        if (m.x < -0.05) m.x = 1.05;
        if (m.x > 1.05) m.x = -0.05;
        if (m.y < -0.05) m.y = 1.05;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clamped;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * clamped;
        p.y += p.vy * clamped;
        p.vy += 260 * clamped;
        p.vx *= 0.96;
        p.rotation += p.vRot * clamped;
        p.alpha = 1 - p.life / p.maxLife;
      }
    }
    render() {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      ctx.fillStyle = "#3d281a";
      ctx.fillRect(0, 0, w, h);
      if (this.bgReady && this.bgImg.naturalWidth > 0) {
        const imgRatio = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
        const viewRatio = w / h;
        let drawW = w;
        let drawH = h;
        let drawX = 0;
        let drawY = 0;
        if (viewRatio > imgRatio) {
          drawH = w / imgRatio;
          drawY = (h - drawH) * 0.5;
        } else {
          drawW = h * imgRatio;
          drawX = (w - drawW) * 0.5;
        }
        ctx.drawImage(this.bgImg, drawX, drawY, drawW, drawH);
      }
      const lampPulse = 0.08 + Math.sin(this.elapsed * 0.9) * 0.02;
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.18, 20, w * 0.5, h * 0.45, Math.max(w, h) * 0.75);
      grad.addColorStop(0, `rgba(255, 232, 185, ${lampPulse})`);
      grad.addColorStop(0.65, "rgba(18, 24, 34, 0.08)");
      grad.addColorStop(1, "rgba(12, 14, 20, 0.42)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      for (const m of this.motes) {
        const a = 0.12 + 0.1 * Math.sin(this.elapsed * 1.4 + m.phase);
        ctx.fillStyle = `rgba(255, 241, 208, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.shape === "rect") {
          ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    dispose() {
      window.removeEventListener("resize", this.resizeHandler);
    }
  };

  // src/data/glossary.ts
  var GLOSSARY_TERMS = [
    {
      id: "primary",
      term: "Primary Source",
      shortDef: "Original, firsthand data or official records.",
      plainExplanation: "A primary source is direct evidence created at the time of an event\u2014like a city budget, a scientific dataset, a school board policy draft, or a court filing. Nobody has filtered or spun it yet.",
      realLifeTip: "Look for links to raw reports, .gov/.edu datasets, or full transcripts rather than someone summarizing them.",
      color: "#1f4e79"
    },
    {
      id: "wire",
      term: "Wire Report",
      shortDef: "Straight-fact reporting written to inform, not persuade.",
      plainExplanation: "Wire journalism focuses on the core who, what, when, and where using verified quotes and neutral wording. Other newsrooms rely on wire reports as a factual backbone.",
      realLifeTip: "Notice calm headlines, named sources, and multiple dates or numbers without emotional adjectives.",
      color: "#2c6e63"
    },
    {
      id: "expert",
      term: "Domain Expert",
      shortDef: "Analysis from a trained specialist who studies the topic.",
      plainExplanation: "A domain expert\u2014such as a transit engineer, education researcher, or hydrologist\u2014explains what raw data actually means and points out trade-offs or hidden risks.",
      realLifeTip: "Check whether the person\u2019s background matches the topic and whether they cite peer-reviewed evidence.",
      color: "#5b3f8c"
    },
    {
      id: "oped",
      term: "Op-Ed (Opinion)",
      shortDef: "A labeled argument showing one informed viewpoint.",
      plainExplanation: 'Short for "opposite the editorial page," an op-ed is a clearly labeled opinion essay. Reading two thoughtful, opposing op-eds helps you see why reasonable people disagree on solutions.',
      realLifeTip: "Op-eds are valuable when paired with opposing views\u2014just never confuse an opinion column with raw fact.",
      color: "#a3571a"
    },
    {
      id: "clickbait",
      term: "Clickbait & Rumor",
      shortDef: "Sensational headlines built to spark outrage or clicks.",
      plainExplanation: 'Clickbait uses ALL-CAPS panic, anonymous "insider" claims, or cherry-picked numbers to grab attention instead of informing you. It weakens a briefing if left inside.',
      realLifeTip: "Pause when a headline makes you instantly angry or shocked\u2014check if any named data or primary source backs it up.",
      color: "#b4232c"
    },
    {
      id: "triangulation",
      term: "Triangulation",
      shortDef: "Cross-checking multiple independent source types.",
      plainExplanation: "Just like navigators use three points to find a true location, critical readers combine primary data, wire reporting, expert context, and diverse viewpoints to see the full picture.",
      realLifeTip: "Never rely on a single post. Combine at least 3\u20135 complementary source types before forming a conclusion.",
      color: "#1b365d"
    },
    {
      id: "consensus",
      term: "Consensus",
      shortDef: "Core facts that reliable, independent sources agree on.",
      plainExplanation: "Consensus is the shared foundation of verified facts\u2014such as project cost, timeline, or measured test results\u2014that hold steady across official records, wire news, and experts.",
      realLifeTip: 'Ask: "What concrete numbers or events do both sides accept as true?"',
      color: "#8a6500"
    },
    {
      id: "divergence",
      term: "Divergence",
      shortDef: "Where informed people interpret the same facts differently.",
      plainExplanation: "Even when everyone agrees on the facts, people may prioritize different values\u2014like speed vs. cost, or privacy vs. convenience. Spotting divergence builds Intellectual Balance.",
      realLifeTip: "Look for the value trade-off behind each opinion rather than assuming one side is acting in bad faith.",
      color: "#0e6274"
    }
  ];
  function getGlossaryById(id) {
    return GLOSSARY_TERMS.find((item) => item.id === id);
  }

  // src/data/weeks.ts
  var WEEKS = [
    {
      weekNumber: 1,
      title: "Metro Rail Expansion",
      topicTag: "WEEK 1 \xB7 LOCAL TRANSIT",
      briefingPrompt: "Assemble 5 verified sources for the City Council\u2019s Friday transit briefing. Include Primary Data, Wire News, a Domain Expert, and BOTH Opposing Op-Eds\u2014while Red-Flagging & Discarding clickbait.",
      timeLimitSeconds: 95,
      unlockedTools: ["stamp"],
      consensusSummary: "Every verified source agrees the 6.2-mile Eastside rail extension costs $420M, takes 4 years to build, and would cut peak commute times by ~18 minutes.",
      divergenceSummary: "Op-Ed A argues rail locks in long-term clean capacity for growing neighborhoods, while Op-Ed B argues rapid electric buses could serve twice as many streets sooner for less money.",
      documents: [
        {
          id: "w1-primary",
          category: "primary",
          categoryLabel: "Primary Source",
          headline: "Metro Transit Authority FY26 Capital Budget & Ridership Forecast",
          outlet: "City Clerk Public Archive (.gov)",
          date: "Mon \xB7 08:15",
          excerpt: "Official engineering filing: 6.2-mile Eastside rail corridor estimated at $420M (55% federal grant), projected 28,000 daily riders, 48-month build schedule.",
          credibilityClue: "Verified Public Filing \xB7 Audited engineering tables & raw cost breakdown.",
          credibilityLevel: "high",
          consensusNote: "Confirms $420M cost, 4-year timeline, and 18-min commute savings.",
          reviewNote: "Essential backbone: raw official figures everyone can check.",
          isClickbait: false
        },
        {
          id: "w1-click-1",
          category: "clickbait",
          categoryLabel: "Viral Post",
          headline: "SHOCKING LEAK: City Secretly Plans to BAN All Cars Downtown?!",
          outlet: "BuzzFlash Daily",
          date: "Tue \xB7 22:10",
          excerpt: 'An unnamed "insider" says the rail plan is a sneaky plot to outlaw family cars by next summer! Share this before they delete it!',
          credibilityClue: "Red Flag \xB7 Anonymous rumor, ALL-CAPS panic, zero official citation.",
          credibilityLevel: "low",
          reviewNote: "Classic outrage clickbait with zero evidence\u2014must be Red-Flagged and discarded.",
          isClickbait: true
        },
        {
          id: "w1-oped-a",
          category: "oped_a",
          categoryLabel: "Op-Ed \xB7 View A",
          headline: "Opinion: Build the Rail Now Before Traffic Gridlocks Eastside",
          outlet: "Daily Herald Opinion",
          date: "Wed \xB7 16:05",
          excerpt: "With federal matching funds expiring next year, delaying rail will cost taxpayers more later. Reliable trains connect students and nurses directly to downtown jobs.",
          credibilityClue: "Labeled Opinion \xB7 Transparent author, argues from shared budget facts.",
          credibilityLevel: "opinion",
          divergenceNote: "Prioritizes long-term high-capacity rail and federal grant timing.",
          reviewNote: "Thoughtful pro-rail perspective\u2014pair with View B for balance.",
          isClickbait: false
        },
        {
          id: "w1-oped-b",
          category: "oped_b",
          categoryLabel: "Op-Ed \xB7 View B",
          headline: "Opinion: Electric Express Buses Could Help More Riders Sooner",
          outlet: "Metro Civic Review",
          date: "Thu \xB7 07:50",
          excerpt: "Four years of torn-up streets will hurt small bakeries and clinics. Dedicated electric bus lanes cost a fraction of rail and can launch across three neighborhoods in 14 months.",
          credibilityClue: "Labeled Opinion \xB7 Transparent author, weighs trade-offs respectfully.",
          credibilityLevel: "opinion",
          divergenceNote: "Prioritizes faster rollout, lower disruption, and flexible bus routes.",
          reviewNote: "Well-reasoned counter-argument\u2014balances View A cleanly.",
          isClickbait: false
        },
        {
          id: "w1-wire",
          category: "wire",
          categoryLabel: "Wire Report",
          headline: "Council Sets Friday Vote on Eastside Rail After Public Hearings",
          outlet: "Civic Wire Service",
          date: "Tue \xB7 11:40",
          excerpt: "More than 140 residents spoke across three hearings this week. Supporters cited faster hospital access; shop owners raised concerns about construction detours.",
          credibilityClue: "Straight-Fact Wire \xB7 Named officials, neutral tone, two-source verification.",
          credibilityLevel: "high",
          consensusNote: "Corroborates vote date and summarizes verified public testimony.",
          reviewNote: "Strong factual reporting with zero partisan spin.",
          isClickbait: false
        },
        {
          id: "w1-click-2",
          category: "clickbait",
          categoryLabel: "Rumor Thread",
          headline: "Trains Are 100% Empty Everywhere\u2014This Viral Photo Proves It!",
          outlet: "HotTake Hub",
          date: "Wed \xB7 19:45",
          excerpt: "One blurry snapshot of an empty train car (taken at 11:50 PM during a storm) proves nobody wants transit. Why won\u2019t the media show you this?!",
          credibilityClue: "Red Flag \xB7 Cherry-picked single photo ignoring full ridership data.",
          credibilityLevel: "low",
          reviewNote: "Misleading anecdote disguised as proof\u2014filter it out!",
          isClickbait: true
        },
        {
          id: "w1-expert",
          category: "expert",
          categoryLabel: "Domain Expert",
          headline: "Civil Engineer: How Rail & Bus Rapid Transit Compare Over 20 Years",
          outlet: "Urban Mobility Institute",
          date: "Wed \xB7 09:20",
          excerpt: "Dr. Priya Nair (20 yrs transit planning): Rail carries higher peak loads and lasts 50+ years, but only hits ridership goals if stations include safe bike and bus feeders.",
          credibilityClue: "Credentialed Specialist \xB7 Peer-reviewed transit lifecycle analysis.",
          credibilityLevel: "high",
          consensusNote: "Accepts the $420M estimate; adds 20-year maintenance context.",
          reviewNote: "Adds expert nuance beyond simple yes/no headlines.",
          isClickbait: false
        },
        {
          id: "w1-click-3",
          category: "clickbait",
          categoryLabel: "Sponsored Ad",
          headline: "5 Reasons Commuters Are Furious (Number 3 Will Blow Your Mind!)",
          outlet: "ClickWave Media",
          date: "Thu \xB7 10:12",
          excerpt: "Sponsored by QuickPark Garages: Discover why everyone supposedly hates waiting for trains, plus a coupon for monthly parking!",
          credibilityClue: "Red Flag \xB7 Paid advertisement disguised as news coverage.",
          credibilityLevel: "low",
          reviewNote: "Undisclosed commercial bias\u2014never include sponsored ads in a briefing.",
          isClickbait: true
        }
      ]
    },
    {
      weekNumber: 2,
      title: "Classroom AI & Devices",
      topicTag: "WEEK 2 \xB7 SCHOOL TECH POLICY",
      briefingPrompt: "Parents and teachers need a clear briefing on the district\u2019s proposed Classroom AI & Phone Policy. Use your new CREDIBILITY LENS tool to inspect hidden source clues!",
      timeLimitSeconds: 95,
      unlockedTools: ["stamp", "lens"],
      introExplanation: {
        id: "tool_lens_intro",
        title: "New Tool Unlocked: Credibility Lens",
        badge: "WEEK 2 UPGRADE",
        body: "Real editors never judge a story by its headline alone\u2014they check who funded it, who is quoted, and whether primary evidence is cited. Click the Credibility Lens button on your desk to reveal Source Verification Clues on every document!",
        tip: "Use the Lens to spot sneaky sponsored posts or disguised rumors that look polite at first glance.",
        toolIcon: "assets/sprites/tool_lens.png"
      },
      consensusSummary: "Verified sources agree that a 20-school pilot reduced classroom phone distractions by 41%, while structured AI tutoring helped struggling math students catch up when teachers guided it.",
      divergenceSummary: "Op-Ed A favors strict phone-free pouches and teacher-paced AI to protect focus and writing skills, while Op-Ed B favors teaching students responsible self-management and AI literacy early.",
      documents: [
        {
          id: "w2-primary",
          category: "primary",
          categoryLabel: "Primary Source",
          headline: "Oakridge School District Pilot Report: Device Policy & Math Outcomes",
          outlet: "Oakridge Board of Education",
          date: "Mon \xB7 09:00",
          excerpt: "Data from 20 middle & high schools (n=4,800): phone-free classrooms saw 41% fewer off-task referrals; teacher-supervised AI practice lifted quiz mastery by 9%.",
          credibilityClue: "Verified Public Dataset \xB7 Large sample size (4,800 students) & open methodology.",
          credibilityLevel: "high",
          consensusNote: "Establishes the 41% distraction drop and 9% supervised AI gain.",
          reviewNote: "Primary district data anchors the entire policy discussion.",
          isClickbait: false
        },
        {
          id: "w2-wire",
          category: "wire",
          categoryLabel: "Wire Report",
          headline: "District Drafts Fall Policy Pairing Phone Lockboxes With AI Guidelines",
          outlet: "Education Wire Desk",
          date: "Tue \xB7 13:15",
          excerpt: "Under the draft rule, phones stay silenced in classroom caddies during lessons, while teachers may approve AI tools for brainstorming and step-by-step math hints.",
          credibilityClue: "Verified Wire \xB7 Quotes superintendent, union rep, and student council.",
          credibilityLevel: "high",
          consensusNote: "Accurately outlines what the draft rule does and does not ban.",
          reviewNote: "Clear, neutral summary of the exact policy on the table.",
          isClickbait: false
        },
        {
          id: "w2-expert",
          category: "expert",
          categoryLabel: "Domain Expert",
          headline: "Cognitive Scientist: Why Friction Matters When Learning With AI",
          outlet: "Journal of Learning Sciences",
          date: "Wed \xB7 10:30",
          excerpt: "Dr. Marcus Bell: AI helps when it asks guiding questions like a tutor, but hurts memory when students copy full answers. Clear rubrics matter more than bans alone.",
          credibilityClue: "Peer-Reviewed Researcher \xB7 Cites 6 longitudinal classroom studies.",
          credibilityLevel: "high",
          consensusNote: "Explains why teacher-guided AI worked in the district pilot.",
          reviewNote: "Crucial scientific context explaining how learning actually works.",
          isClickbait: false
        },
        {
          id: "w2-oped-a",
          category: "oped_a",
          categoryLabel: "Op-Ed \xB7 View A",
          headline: "Opinion: Give Teens Six Hours of Real Focus Without Constant Pings",
          outlet: "Parent & Teacher Forum",
          date: "Wed \xB7 17:20",
          excerpt: "Even adults struggle to ignore notifications. Storing phones during class lets kids talk face-to-face at lunch and write their own essays before leaning on AI.",
          credibilityClue: "Labeled Opinion \xB7 Written by a 10th-grade English teacher; transparent view.",
          credibilityLevel: "opinion",
          divergenceNote: "Values deep attention, face-to-face social time, and core writing.",
          reviewNote: "Strong teacher/parent argument for firm classroom boundaries.",
          isClickbait: false
        },
        {
          id: "w2-oped-b",
          category: "oped_b",
          categoryLabel: "Op-Ed \xB7 View B",
          headline: "Opinion: Teach Digital Judgment Instead of Locking Tech Away",
          outlet: "Youth Civic Gazette",
          date: "Thu \xB7 08:40",
          excerpt: "Students will use AI and phones in college and jobs. Coached self-regulation\u2014plus emergency family check-ins\u2014prepares us better than blanket lockboxes.",
          credibilityClue: "Labeled Opinion \xB7 Co-authored by high school student council & STEM coach.",
          credibilityLevel: "opinion",
          divergenceNote: "Values real-world digital literacy, trust, and family communication.",
          reviewNote: "Thoughtful student-centered counter-view\u2014pairs cleanly with View A.",
          isClickbait: false
        },
        {
          id: "w2-click-1",
          category: "clickbait",
          categoryLabel: "Viral Post",
          headline: "AI Homework Bots Are Literally Erasing Kids\u2019 Brains Overnight!",
          outlet: "PanicScroll Network",
          date: "Tue \xB7 20:05",
          excerpt: "A viral video claims one week of AI use shrinks teen IQ by 30 points! No study is linked, just dramatic music and scary red arrows.",
          credibilityClue: "Red Flag \xB7 Fabricated statistic, zero study link, fear-mongering.",
          credibilityLevel: "low",
          reviewNote: "Unverified fear-bait with fake numbers\u2014flag and discard!",
          isClickbait: true
        },
        {
          id: "w2-click-2",
          category: "clickbait",
          categoryLabel: "Sponsored Piece",
          headline: "Why Every School MUST Buy TurboTutor AI Subscriptions Today",
          outlet: "EdTech Insider Promo",
          date: "Wed \xB7 14:10",
          excerpt: "Independent-looking article claiming traditional teachers are obsolete\u2014fine print at the bottom reveals it was paid for by TurboTutor Software Inc.",
          credibilityClue: "Red Flag \xB7 Hidden corporate sponsorship & conflict of interest.",
          credibilityLevel: "low",
          reviewNote: "Native advertising pretending to be journalism\u2014filter it out!",
          isClickbait: true
        },
        {
          id: "w2-click-3",
          category: "clickbait",
          categoryLabel: "Rumor Thread",
          headline: "RUMOR: Principals Secretly Reading Student Texts From Lockboxes?!",
          outlet: "CampusWhisperz",
          date: "Thu \xB7 09:55",
          excerpt: "Someone\u2019s cousin heard lockboxes scan phones automatically. (In reality, they are simple fabric pouches with zero electronics.)",
          credibilityClue: "Red Flag \xB7 Unverified hearsay contradicted by basic physical facts.",
          credibilityLevel: "low",
          reviewNote: "Classic hearsay rumor\u2014Red Flag it so readers aren\u2019t misled.",
          isClickbait: true
        }
      ]
    },
    {
      weekNumber: 3,
      title: "Green Basin Water Plan",
      topicTag: "WEEK 3 \xB7 URBAN WATER CONSERVATION",
      briefingPrompt: "Reservoir levels hit a 10-year low. Assemble the final triangulated briefing using BOTH the Credibility Lens and your new CONSENSUS HIGHLIGHTER to separate shared facts from value trade-offs!",
      timeLimitSeconds: 95,
      unlockedTools: ["stamp", "lens", "highlighter"],
      introExplanation: {
        id: "tool_highlighter_intro",
        title: "New Tool Unlocked: Consensus Highlighter",
        badge: "WEEK 3 UPGRADE",
        body: "Master curators spot TWO things at once: CONSENSUS (shared facts that reliable sources agree on) and DIVERGENCE (where thoughtful viewpoints weigh different solutions). Toggle the Consensus Highlighter to see shared facts in gold and differing priorities in teal!",
        tip: "Combine Consensus sources (Primary + Wire + Expert) with Divergent views (Op-Ed A + Op-Ed B) for a 100% Triangulated Briefing!",
        toolIcon: "assets/sprites/tool_highlighter.png"
      },
      consensusSummary: "Verified sources agree Green Basin reservoirs are at 58% capacity after three dry winters, and fixing municipal pipe leaks plus turf rebates could save 18% of annual water use.",
      divergenceSummary: "Op-Ed A urges tiered water pricing and lawn-replacement rules to cut demand quickly, while Op-Ed B favors investing in stormwater capture parks and recycled water plants so families aren\u2019t hit with higher bills.",
      documents: [
        {
          id: "w3-primary",
          category: "primary",
          categoryLabel: "Primary Source",
          headline: "Regional Water Board Hydrological Bulletin & Leak Audit (Q3)",
          outlet: "State Water Resources Dept.",
          date: "Mon \xB7 07:45",
          excerpt: "Reservoir storage stands at 58% of historical average. Municipal distribution leaks account for 11% of losses; residential outdoor irrigation accounts for 44% of summer use.",
          credibilityClue: "Verified Agency Data \xB7 Direct reservoir sensor logs & meter audits.",
          credibilityLevel: "high",
          consensusNote: "CONSENSUS: 58% reservoir level, 11% pipe leak loss, 44% summer lawn use.",
          reviewNote: "Hard sensor data\u2014ground truth for the entire city plan.",
          isClickbait: false
        },
        {
          id: "w3-wire",
          category: "wire",
          categoryLabel: "Wire Report",
          headline: "Mayor Proposes 3-Year Water Resilience Package Ahead of Dry Summer",
          outlet: "Regional Civic Wire",
          date: "Tue \xB7 12:30",
          excerpt: "The draft plan pairs $35M in aging pipe repairs with voluntary native-garden rebates and a proposed surcharge on the top 10% highest residential water users.",
          credibilityClue: "Straight-Fact Wire \xB7 Verified bill text & multi-party quotes.",
          credibilityLevel: "high",
          consensusNote: "CONSENSUS: Confirms $35M pipe repairs + rebate & surcharge proposals.",
          reviewNote: "Accurate, balanced reporting on the exact proposal.",
          isClickbait: false
        },
        {
          id: "w3-expert",
          category: "expert",
          categoryLabel: "Domain Expert",
          headline: "Hydrologist: Combining Leak Repairs With Rainwater Capture Works Best",
          outlet: "Freshwater Science Review",
          date: "Wed \xB7 11:00",
          excerpt: "Dr. Elena Soto: Fixing leaks and swapping thirsty turf cuts demand by 18% fast, while permeable parks recharge underground aquifers for future droughts.",
          credibilityClue: "Peer-Reviewed Hydrologist \xB7 15 years basin modeling data.",
          credibilityLevel: "high",
          consensusNote: "CONSENSUS: Confirms 18% savings from leak fixes + native landscaping.",
          reviewNote: "Connects short-term conservation with long-term supply science.",
          isClickbait: false
        },
        {
          id: "w3-oped-a",
          category: "oped_a",
          categoryLabel: "Op-Ed \xB7 View A",
          headline: "Opinion: Fair Tiered Pricing Protects Everyday Families & Saves Water Fast",
          outlet: "Basin Chronicle Opinion",
          date: "Wed \xB7 15:50",
          excerpt: "Keep basic household water affordable, but charge more for giant ornamental lawns during drought. Clear price signals worked in neighboring cities within one season.",
          credibilityClue: "Labeled Opinion \xB7 Water-conservation advocate citing real city pilots.",
          credibilityLevel: "opinion",
          divergenceNote: "DIVERGENCE: Favors fast demand reduction via tiered conservation pricing.",
          reviewNote: "Clear, constructive argument for demand-side conservation.",
          isClickbait: false
        },
        {
          id: "w3-oped-b",
          category: "oped_b",
          categoryLabel: "Op-Ed \xB7 View B",
          headline: "Opinion: Build Stormwater Parks & Recycled Supply Before Raising Rates",
          outlet: "Civic Builders Forum",
          date: "Thu \xB7 08:25",
          excerpt: "Large multi-generational households can accidentally hit high pricing tiers. Let\u2019s invest first in pipe upgrades, recycled park irrigation, and neighborhood rain gardens.",
          credibilityClue: "Labeled Opinion \xB7 Community housing & infrastructure coalition.",
          credibilityLevel: "opinion",
          divergenceNote: "DIVERGENCE: Prioritizes supply infrastructure & protecting large households.",
          reviewNote: "Important equity perspective\u2014balances View A thoughtfully.",
          isClickbait: false
        },
        {
          id: "w3-click-1",
          category: "clickbait",
          categoryLabel: "Viral Post",
          headline: "TAPS RUNNING DRY BY FRIDAY?! Stock Up on Bottled Water NOW!",
          outlet: "DoomAlert Daily",
          date: "Tue \xB7 21:30",
          excerpt: "Fake countdown graphic claiming the city will shut off drinking water this weekend! Officials confirm drinking supply is secure for 18+ months.",
          credibilityClue: "Red Flag \xB7 Fabricated panic graphic designed for viral shares.",
          credibilityLevel: "low",
          reviewNote: "Dangerous panic clickbait\u2014Red Flag and remove immediately.",
          isClickbait: true
        },
        {
          id: "w3-click-2",
          category: "clickbait",
          categoryLabel: "Rumor Thread",
          headline: "It Rained Tuesday, So the 3-Year Drought Is Totally Fake!",
          outlet: "SnarkFeed Social",
          date: "Wed \xB7 18:15",
          excerpt: "A single afternoon thunderstorm filled my driveway puddle\u2014proof that water scientists are making the whole thing up!",
          credibilityClue: "Red Flag \xB7 Confuses one day of local weather with multi-year storage.",
          credibilityLevel: "low",
          reviewNote: "Weather vs. reservoir storage fallacy\u2014filter it out!",
          isClickbait: true
        },
        {
          id: "w3-click-3",
          category: "clickbait",
          categoryLabel: "Sponsored Ad",
          headline: "Miracle Yard Spray Cuts Water Use 99% (Doctors Hate This Trick!)",
          outlet: "LawnMagic Deals",
          date: "Thu \xB7 10:05",
          excerpt: "Buy our $89 mystery bottle today! Zero lab tests, glowing fake reviews, and an aggressive buy-now popup.",
          credibilityClue: "Red Flag \xB7 Unverified miracle product pitch with fake testimonials.",
          credibilityLevel: "low",
          reviewNote: "Commercial scam/ad\u2014keep it far out of the briefing folder.",
          isClickbait: true
        }
      ]
    }
  ];

  // src/scoring.ts
  function evaluateBriefing(week, states, timeRemaining) {
    const byId = new Map(week.documents.map((d) => [d.id, d]));
    const folderCards = [];
    const discardCards = [];
    let redFlagsCorrect = 0;
    let redFlagsWrong = 0;
    for (const doc of week.documents) {
      const st = states.get(doc.id);
      if (!st) continue;
      if (st.location === "folder") folderCards.push(doc);
      if (st.location === "discard") discardCards.push(doc);
      if (st.redFlagged) {
        if (doc.isClickbait) redFlagsCorrect += 1;
        else redFlagsWrong += 1;
      }
    }
    const totalClickbait = week.documents.filter((d) => d.isClickbait).length;
    const clickbaitInFolder = folderCards.filter((d) => d.isClickbait).length;
    const clickbaitDiscarded = discardCards.filter((d) => d.isClickbait).length;
    const clickbaitFiltered = totalClickbait - clickbaitInFolder;
    const hasPrimary = folderCards.some((d) => d.category === "primary");
    const hasWire = folderCards.some((d) => d.category === "wire");
    const hasExpert = folderCards.some((d) => d.category === "expert");
    const hasOpEdA = folderCards.some((d) => d.category === "oped_a");
    const hasOpEdB = folderCards.some((d) => d.category === "oped_b");
    let clarity = 0;
    if (hasPrimary) clarity += 38;
    if (hasWire) clarity += 32;
    if (hasExpert) clarity += 30;
    clarity -= clickbaitInFolder * 28;
    clarity -= redFlagsWrong * 8;
    const clarityScore = Math.max(0, Math.min(100, clarity));
    let balance = 0;
    if (hasOpEdA && hasOpEdB) {
      balance = 90;
      if (hasPrimary || hasWire) balance = 100;
    } else if (hasOpEdA || hasOpEdB) {
      balance = 45;
    } else if (folderCards.length > 0 && clickbaitInFolder === 0) {
      balance = 25;
    }
    balance -= clickbaitInFolder * 20;
    const balanceScore = Math.max(0, Math.min(100, balance));
    const triangulated = hasPrimary && hasWire && hasExpert && hasOpEdA && hasOpEdB && clickbaitInFolder === 0;
    const badgesEarned = [];
    if (clarityScore >= 85 && clickbaitInFolder === 0) {
      badgesEarned.push("clarity");
    }
    if (balanceScore >= 90 && hasOpEdA && hasOpEdB && clickbaitInFolder === 0) {
      badgesEarned.push("balance");
    }
    if (clickbaitInFolder === 0 && (redFlagsCorrect >= 2 || clickbaitDiscarded >= 2)) {
      badgesEarned.push("factchecker");
    }
    const timeBonus = folderCards.length >= 5 && clickbaitInFolder === 0 ? Math.round(timeRemaining * 2) : 0;
    const totalScore = Math.max(
      0,
      Math.round(
        clarityScore * 5 + balanceScore * 4 + redFlagsCorrect * 75 + clickbaitDiscarded * 40 + (triangulated ? 250 : 0) + timeBonus - redFlagsWrong * 40
      )
    );
    const feedbackItems = [];
    for (const doc of folderCards) {
      feedbackItems.push({
        headline: doc.headline,
        categoryLabel: doc.categoryLabel,
        outcome: doc.isClickbait ? "bad" : "good",
        detail: doc.isClickbait ? `Clickbait slipped into the folder! ${doc.reviewNote}` : `Filed in briefing: ${doc.reviewNote}`
      });
    }
    for (const doc of week.documents) {
      if (!doc.isClickbait && !folderCards.some((f) => f.id === doc.id)) {
        feedbackItems.push({
          headline: doc.headline,
          categoryLabel: doc.categoryLabel,
          outcome: "warn",
          detail: `Left out of folder \u2014 adding this ${doc.categoryLabel} boosts triangulation.`
        });
      }
    }
    void byId;
    return {
      weekNumber: week.weekNumber,
      clarityScore,
      balanceScore,
      clickbaitFiltered,
      totalClickbait,
      redFlagsCorrect,
      redFlagsWrong,
      triangulated,
      totalScore,
      badgesEarned,
      feedbackItems
    };
  }

  // src/storage.ts
  var SAVE_KEY = "signal_briefing_profile_v1";
  var VALID_BADGES = /* @__PURE__ */ new Set(["clarity", "balance", "factchecker"]);
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highestWeekUnlocked: 1,
    totalScore: 0,
    badges: [],
    bestWeekScores: {},
    seenExplanations: [],
    tutorialCompleted: false
  };
  async function loadProfile() {
    const raw = await loadState(SAVE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_SAVE);
    }
    const highestWeek = Number.isFinite(raw.highestWeekUnlocked) && raw.highestWeekUnlocked >= 1 ? Math.min(3, Math.floor(raw.highestWeekUnlocked)) : 1;
    const totalScore = Number.isFinite(raw.totalScore) ? Math.max(0, Math.floor(raw.totalScore)) : 0;
    const badges = Array.isArray(raw.badges) ? raw.badges.filter((b) => VALID_BADGES.has(b)) : [];
    const bestWeekScores = {};
    if (raw.bestWeekScores && typeof raw.bestWeekScores === "object") {
      for (const [k, v] of Object.entries(raw.bestWeekScores)) {
        const wk = Number(k);
        if (Number.isFinite(wk) && Number.isFinite(v)) {
          bestWeekScores[wk] = Math.max(0, Math.floor(v));
        }
      }
    }
    const seenExplanations = Array.isArray(raw.seenExplanations) ? raw.seenExplanations.filter((id) => typeof id === "string") : [];
    return {
      schemaVersion: 1,
      highestWeekUnlocked: highestWeek,
      totalScore,
      badges: Array.from(new Set(badges)),
      bestWeekScores,
      seenExplanations: Array.from(new Set(seenExplanations)),
      tutorialCompleted: Boolean(raw.tutorialCompleted)
    };
  }
  async function saveProfile(profile) {
    await saveState(SAVE_KEY, profile);
  }
  function bindAutoSave(getProfile) {
    return registerAutoSave(() => ({ [SAVE_KEY]: getProfile() }), {
      intervalMs: 12e3
    });
  }

  // src/main.ts
  var BADGE_META = {
    clarity: {
      name: "Clarity",
      desc: "Built a verified factual backbone with zero clickbait.",
      icon: "assets/sprites/badge_clarity.png"
    },
    balance: {
      name: "Intellectual Balance",
      desc: "Paired both opposing op-eds alongside verified facts.",
      icon: "assets/sprites/badge_balance.png"
    },
    factchecker: {
      name: "Fact-Checker",
      desc: "Red-flagged and filtered misleading clickbait & rumors.",
      icon: "assets/sprites/badge_factchecker.png"
    }
  };
  var SignalBriefingGame = class {
    appEl;
    deskCanvas;
    audio;
    profile = structuredClone(DEFAULT_SAVE);
    screen = "title";
    selectedWeekNum = 1;
    currentWeek = WEEKS[0];
    cardStates = /* @__PURE__ */ new Map();
    timeRemaining = 95;
    lastTickSecond = -1;
    paused = false;
    activeTool = null;
    lensEnabled = false;
    highlighterEnabled = false;
    tutorialStep = 0;
    // 0 = inactive, 1 = file primary, 2 = flag & discard clickbait, 3 = pair op-eds
    activeModal = null;
    lastResult = null;
    sessionScore = 0;
    toastText = "";
    toastTimeout = null;
    // Pointer drag state
    dragCardId = null;
    dragGhostEl = null;
    dragStartX = 0;
    dragStartY = 0;
    dragging = false;
    rafId = 0;
    lastFrameMs = 0;
    unsubAutoSave = null;
    constructor(canvasEl2, appEl2) {
      this.appEl = appEl2;
      this.deskCanvas = new DeskCanvas(canvasEl2);
      this.audio = new DeskAudio();
      this.bindGlobalInputs();
      this.registerWindowHandle();
    }
    async init() {
      try {
        if (document.fonts && document.fonts.ready) {
          await Promise.race([
            document.fonts.ready,
            new Promise((resolve) => setTimeout(resolve, 1200))
          ]);
        }
      } catch {
      }
      this.profile = await loadProfile();
      this.selectedWeekNum = Math.min(this.profile.highestWeekUnlocked, WEEKS.length);
      this.unsubAutoSave = bindAutoSave(() => this.profile);
      this.render();
      this.lastFrameMs = performance.now();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }
    loop(nowMs) {
      const dt = Math.min(0.1, Math.max(0, (nowMs - this.lastFrameMs) / 1e3));
      this.lastFrameMs = nowMs;
      this.stepSimulation(dt);
      this.deskCanvas.render();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }
    stepSimulation(dt) {
      this.deskCanvas.step(dt);
      if (this.screen === "playing" && !this.paused && !this.activeModal && this.tutorialStep === 0) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        const sec = Math.ceil(this.timeRemaining);
        this.updateTimerDom(sec);
        if (sec <= 15 && sec > 0 && sec !== this.lastTickSecond) {
          this.lastTickSecond = sec;
          this.audio.play("tick", { volume: 0.45, jitter: 0.01 });
        }
        if (this.timeRemaining <= 0) {
          this.submitBriefing();
        }
      }
    }
    updateTimerDom(sec) {
      const el = this.appEl.querySelector("[data-hud-timer]");
      if (!el) return;
      const mins = Math.floor(sec / 60);
      const rem = sec % 60;
      const formatted = `${mins}:${rem.toString().padStart(2, "0")}`;
      if (el.textContent !== formatted) {
        el.textContent = formatted;
      }
      el.classList.toggle("urgent", sec <= 15);
    }
    startWeek(weekNum) {
      this.audio.unlockAndStartBgm();
      const targetNum = weekNum ?? this.selectedWeekNum;
      const found = WEEKS.find((w) => w.weekNumber === targetNum) ?? WEEKS[0];
      this.currentWeek = found;
      this.selectedWeekNum = found.weekNumber;
      this.cardStates.clear();
      for (const doc of found.documents) {
        this.cardStates.set(doc.id, {
          id: doc.id,
          location: "desk",
          slotIndex: null,
          redFlagged: false
        });
      }
      this.timeRemaining = found.timeLimitSeconds;
      this.lastTickSecond = -1;
      this.activeTool = null;
      this.lensEnabled = false;
      this.highlighterEnabled = false;
      this.paused = false;
      this.lastResult = null;
      this.activeModal = null;
      this.screen = "playing";
      if (found.weekNumber === 1 && !this.profile.tutorialCompleted) {
        this.tutorialStep = 1;
      } else {
        this.tutorialStep = 0;
        if (found.introExplanation && !this.profile.seenExplanations.includes(found.introExplanation.id)) {
          this.profile.seenExplanations.push(found.introExplanation.id);
          this.activeModal = {
            kind: "explanation",
            title: found.introExplanation.title,
            badge: found.introExplanation.badge,
            body: found.introExplanation.body,
            tip: found.introExplanation.tip,
            toolIcon: found.introExplanation.toolIcon
          };
          void saveProfile(this.profile);
        }
      }
      this.audio.play("pickup");
      this.render();
    }
    getFolderCards() {
      const filled = [];
      for (const doc of this.currentWeek.documents) {
        const st = this.cardStates.get(doc.id);
        if (st?.location === "folder" && st.slotIndex !== null) {
          filled.push({ slot: st.slotIndex, doc });
        }
      }
      filled.sort((a, b) => a.slot - b.slot);
      return filled.map((item) => item.doc);
    }
    getNextOpenSlot() {
      const used = /* @__PURE__ */ new Set();
      for (const st of this.cardStates.values()) {
        if (st.location === "folder" && st.slotIndex !== null) {
          used.add(st.slotIndex);
        }
      }
      for (let i = 0; i < 5; i++) {
        if (!used.has(i)) return i;
      }
      return null;
    }
    fileCard(cardId, clientX, clientY) {
      const doc = this.currentWeek.documents.find((d) => d.id === cardId);
      const st = this.cardStates.get(cardId);
      if (!doc || !st) return;
      if (st.location === "folder") return;
      const slot = this.getNextOpenSlot();
      if (slot === null) {
        this.audio.play("error");
        this.showToast("Briefing Folder is full (5/5). Remove a card to swap.");
        return;
      }
      st.location = "folder";
      st.slotIndex = slot;
      this.audio.play("folder");
      if (clientX !== void 0 && clientY !== void 0) {
        this.deskCanvas.spawnBurst(clientX, clientY, "folder");
      }
      if (doc.isClickbait) {
        this.showToast("Careful! Double-check that headline\u2014is it verified or clickbait?");
      } else if (doc.category === "oped_a" || doc.category === "oped_b") {
        const folderDocs = this.getFolderCards();
        const hasA = folderDocs.some((d) => d.category === "oped_a");
        const hasB = folderDocs.some((d) => d.category === "oped_b");
        if (hasA && hasB) {
          this.audio.play("badge", { volume: 0.55 });
          this.showToast("Intellectual Balance! Both opposing Op-Eds paired.");
        }
      }
      this.advanceTutorialIfMatched("file", doc);
      this.render();
    }
    returnCardToDesk(cardId) {
      const st = this.cardStates.get(cardId);
      if (!st) return;
      st.location = "desk";
      st.slotIndex = null;
      this.audio.play("pickup");
      this.render();
    }
    discardCard(cardId, clientX, clientY) {
      const doc = this.currentWeek.documents.find((d) => d.id === cardId);
      const st = this.cardStates.get(cardId);
      if (!doc || !st) return;
      st.location = "discard";
      st.slotIndex = null;
      this.audio.play("discard");
      if (clientX !== void 0 && clientY !== void 0) {
        this.deskCanvas.spawnBurst(clientX, clientY, "discard");
      }
      if (doc.isClickbait) {
        this.showToast(
          st.redFlagged ? "Clickbait Red-Flagged & filtered! (+75 bonus)" : "Clickbait discarded! Tip: Red-Flag it first for bonus accuracy."
        );
      } else {
        this.showToast("Reliable source discarded\u2014click Discard Tray to recover if needed.");
      }
      this.advanceTutorialIfMatched("discard", doc);
      this.render();
    }
    toggleRedFlag(cardId, clientX, clientY) {
      const doc = this.currentWeek.documents.find((d) => d.id === cardId);
      const st = this.cardStates.get(cardId);
      if (!doc || !st) return;
      st.redFlagged = !st.redFlagged;
      this.audio.play("stamp");
      if (clientX !== void 0 && clientY !== void 0) {
        this.deskCanvas.spawnBurst(clientX, clientY, "stamp");
      }
      if (st.redFlagged) {
        this.showToast(
          doc.isClickbait ? "RED FLAG stamped! Now discard this clickbait into the Discard Tray." : "RED FLAG stamped! Wait\u2014check if this source is actually reliable."
        );
      }
      this.advanceTutorialIfMatched("flag", doc);
      this.render();
      const stampedEl = this.appEl.querySelector(`[data-card-id="${cardId}"] .red-flag-stamp-mark`);
      if (stampedEl) {
        gsapWithCSS.fromTo(
          stampedEl,
          { scale: 1.9, opacity: 0, rotation: -22 },
          { scale: 1, opacity: 1, rotation: -10, duration: 0.24, ease: "back.out(2)" }
        );
      }
    }
    toggleTool(tool) {
      if (!this.currentWeek.unlockedTools.includes(tool)) {
        this.showToast(
          tool === "lens" ? "Unlocks in Week 2: Credibility Lens!" : "Unlocks in Week 3: Consensus Highlighter!"
        );
        return;
      }
      this.audio.play("tool");
      if (tool === "stamp") {
        this.activeTool = this.activeTool === "stamp" ? null : "stamp";
        this.showToast(
          this.activeTool === "stamp" ? "Red Flag Stamp active\u2014click any document to stamp it!" : "Red Flag Stamp put back on desk."
        );
      } else if (tool === "lens") {
        this.lensEnabled = !this.lensEnabled;
        this.showToast(
          this.lensEnabled ? "Credibility Lens ON: inspecting funding & source verification clues." : "Credibility Lens OFF."
        );
      } else if (tool === "highlighter") {
        this.highlighterEnabled = !this.highlighterEnabled;
        this.showToast(
          this.highlighterEnabled ? "Consensus Highlighter ON: gold = shared facts, blue = diverging views." : "Consensus Highlighter OFF."
        );
      }
      this.render();
    }
    advanceTutorialIfMatched(action, doc) {
      if (this.tutorialStep === 1 && action === "file" && doc.category === "primary") {
        this.tutorialStep = 2;
      } else if (this.tutorialStep === 2 && doc.isClickbait) {
        const st = this.cardStates.get(doc.id);
        if (st?.redFlagged && st.location === "discard") {
          this.tutorialStep = 3;
        }
      } else if (this.tutorialStep === 3 && action === "file") {
        const folderDocs = this.getFolderCards();
        const hasA = folderDocs.some((d) => d.category === "oped_a");
        const hasB = folderDocs.some((d) => d.category === "oped_b");
        if (hasA && hasB) {
          this.tutorialStep = 0;
          this.profile.tutorialCompleted = true;
          void saveProfile(this.profile);
          this.activeModal = {
            kind: "explanation",
            title: "Triangulation Unlocked!",
            badge: "TUTORIAL COMPLETE",
            body: "Great work! You filed a Primary Source, Red-Flagged & discarded Clickbait, and balanced both Opposing Op-Eds. Now add the Wire Report and Domain Expert to complete your 5-source Briefing Folder before the timer runs out!",
            tip: 'Click "Submit Briefing" once all 5 slots are filled to earn Clarity, Intellectual Balance, and Fact-Checker badges.'
          };
        }
      }
    }
    submitBriefing() {
      if (this.screen !== "playing") return;
      const result = evaluateBriefing(this.currentWeek, this.cardStates, this.timeRemaining);
      this.lastResult = result;
      this.sessionScore += result.totalScore;
      this.screen = "review";
      this.activeModal = null;
      this.tutorialStep = 0;
      this.profile.tutorialCompleted = true;
      this.profile.totalScore = Math.max(this.profile.totalScore, this.sessionScore);
      const prevBest = this.profile.bestWeekScores[this.currentWeek.weekNumber] ?? 0;
      this.profile.bestWeekScores[this.currentWeek.weekNumber] = Math.max(prevBest, result.totalScore);
      for (const b of result.badgesEarned) {
        if (!this.profile.badges.includes(b)) {
          this.profile.badges.push(b);
        }
      }
      if (result.clarityScore >= 50 && this.currentWeek.weekNumber < WEEKS.length) {
        this.profile.highestWeekUnlocked = Math.max(
          this.profile.highestWeekUnlocked,
          this.currentWeek.weekNumber + 1
        );
      }
      void saveProfile(this.profile);
      this.audio.play(result.badgesEarned.length > 0 ? "complete" : "folder");
      if (result.badgesEarned.length > 0) {
        this.deskCanvas.spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.35, "confetti");
      }
      this.render();
    }
    showToast(msg) {
      this.toastText = msg;
      const existing = document.querySelector(".toast-msg");
      if (existing) existing.remove();
      const toast = document.createElement("div");
      toast.className = "toast-msg";
      toast.textContent = msg;
      document.body.appendChild(toast);
      gsapWithCSS.fromTo(toast, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.18 });
      if (this.toastTimeout !== null) window.clearTimeout(this.toastTimeout);
      this.toastTimeout = window.setTimeout(() => {
        gsapWithCSS.to(toast, {
          opacity: 0,
          y: 8,
          duration: 0.2,
          onComplete: () => toast.remove()
        });
      }, 2600);
    }
    bindGlobalInputs() {
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.startWeek();
          return;
        }
        if (this.screen !== "playing") return;
        if (e.key === "Escape" && this.activeModal) {
          this.activeModal = null;
          this.render();
        } else if (e.key === "1") {
          this.toggleTool("stamp");
        } else if (e.key === "2") {
          this.toggleTool("lens");
        } else if (e.key === "3") {
          this.toggleTool("highlighter");
        } else if (e.key.toLowerCase() === "g") {
          this.openGlossary();
        } else if (e.key.toLowerCase() === "m") {
          this.audio.toggleMute();
          this.render();
        } else if (e.key === "Enter" && !this.activeModal && this.getFolderCards().length === 5) {
          this.submitBriefing();
        }
      });
      window.addEventListener("pointermove", (e) => this.onPointerMove(e));
      window.addEventListener("pointerup", (e) => this.onPointerUp(e));
      window.addEventListener("pointercancel", (e) => this.onPointerUp(e));
    }
    startCardDrag(e, cardId, cardEl) {
      if (this.activeTool === "stamp") return;
      if (e.target.closest("button")) return;
      this.dragCardId = cardId;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.dragging = false;
      this.audio.unlockAndStartBgm();
      const ghost = cardEl.cloneNode(true);
      ghost.classList.add("drag-ghost");
      ghost.style.left = `${e.clientX - 120}px`;
      ghost.style.top = `${e.clientY - 40}px`;
      ghost.style.display = "none";
      document.body.appendChild(ghost);
      this.dragGhostEl = ghost;
    }
    onPointerMove(e) {
      if (!this.dragCardId || !this.dragGhostEl) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      if (!this.dragging && Math.hypot(dx, dy) > 8) {
        this.dragging = true;
        this.dragGhostEl.style.display = "block";
        this.audio.play("pickup", { volume: 0.5 });
      }
      if (!this.dragging) return;
      this.dragGhostEl.style.left = `${e.clientX - 120}px`;
      this.dragGhostEl.style.top = `${e.clientY - 40}px`;
      const folderEl = this.appEl.querySelector("[data-drop-folder]");
      const discardEl = this.appEl.querySelector("[data-drop-discard]");
      if (folderEl) {
        const r = folderEl.getBoundingClientRect();
        folderEl.classList.toggle(
          "drop-active",
          e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
        );
      }
      if (discardEl) {
        const r = discardEl.getBoundingClientRect();
        discardEl.classList.toggle(
          "drop-active",
          e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
        );
      }
    }
    onPointerUp(e) {
      if (!this.dragCardId) return;
      const cardId = this.dragCardId;
      const wasDragging = this.dragging;
      this.dragCardId = null;
      this.dragging = false;
      if (this.dragGhostEl) {
        this.dragGhostEl.remove();
        this.dragGhostEl = null;
      }
      const folderEl = this.appEl.querySelector("[data-drop-folder]");
      const discardEl = this.appEl.querySelector("[data-drop-discard]");
      folderEl?.classList.remove("drop-active");
      discardEl?.classList.remove("drop-active");
      if (!wasDragging) return;
      if (folderEl) {
        const r = folderEl.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
          this.fileCard(cardId, e.clientX, e.clientY);
          return;
        }
      }
      if (discardEl) {
        const r = discardEl.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
          this.discardCard(cardId, e.clientX, e.clientY);
          return;
        }
      }
    }
    openGlossary() {
      this.audio.play("pickup", { volume: 0.5 });
      this.activeModal = {
        kind: "glossary",
        title: "Editorial Glossary",
        badge: "PLAIN-LANGUAGE GUIDE"
      };
      this.render();
    }
    openTermPopup(category) {
      const key = category === "oped_a" || category === "oped_b" ? "oped" : category;
      const term = getGlossaryById(key);
      if (!term) return;
      this.audio.play("pickup", { volume: 0.45 });
      this.activeModal = {
        kind: "term",
        title: term.term,
        badge: "SOURCE DEFINITION",
        body: term.plainExplanation,
        tip: `In real life: ${term.realLifeTip}`,
        termId: term.id
      };
      this.render();
    }
    openDiscardRecovery() {
      this.audio.play("pickup", { volume: 0.45 });
      this.activeModal = {
        kind: "discard_review",
        title: "Discard Tray",
        badge: "FILTERED ITEMS"
      };
      this.render();
    }
    render() {
      if (this.screen === "title") {
        this.appEl.innerHTML = this.renderTitleHtml();
        this.wireTitleEvents();
        return;
      }
      if (this.screen === "review" && this.lastResult) {
        this.appEl.innerHTML = this.renderDeskHtml() + this.renderReviewModalHtml(this.lastResult);
        this.wireReviewEvents();
        return;
      }
      this.appEl.innerHTML = this.renderDeskHtml() + (this.activeModal ? this.renderModalHtml(this.activeModal) : "");
      this.wireDeskEvents();
    }
    renderTitleHtml() {
      const allBadges = ["clarity", "balance", "factchecker"];
      const badgeIcons = allBadges.map((id) => {
        const earned = this.profile.badges.includes(id);
        return `<img class="title-badge-mini ${earned ? "" : "locked"}" src="${BADGE_META[id].icon}" alt="${BADGE_META[id].name}" title="${BADGE_META[id].name}${earned ? " (Earned)" : " (Locked)"}" />`;
      }).join("");
      const weekButtons = WEEKS.map((wk) => {
        const unlocked = wk.weekNumber <= this.profile.highestWeekUnlocked;
        const selected = wk.weekNumber === this.selectedWeekNum;
        const best = this.profile.bestWeekScores[wk.weekNumber];
        return `
        <button class="week-pill ${selected ? "selected" : ""}" data-select-week="${wk.weekNumber}" ${unlocked ? "" : "disabled"}>
          <strong>WEEK ${wk.weekNumber}${best ? ` \xB7 ${best} pts` : ""}</strong>
          ${wk.title}
        </button>
      `;
      }).join("");
      return `
      <div class="title-screen">
        <div class="title-folder-card">
          <div class="title-kicker">WEEKLY NEWSROOM SIMULATION</div>
          <h1 class="title-masthead">Signal Briefing Desk</h1>
          <p class="title-subtitle">
            Curate a balanced <strong>5-source briefing folder</strong> before deadline. Combine
            <strong>Primary Data</strong>, <strong>Wire News</strong>, <strong>Domain Experts</strong>,
            and <strong>Opposing Op-Eds</strong>\u2014while Red-Flagging sensational clickbait.
          </p>

          <div class="title-pillars">
            <div class="pillar-chip">
              <strong>1. TRIANGULATE</strong>
              Verify facts across primary records, wire news &amp; experts.
            </div>
            <div class="pillar-chip">
              <strong>2. BALANCE VIEWS</strong>
              Pair Op-Ed View A &amp; View B to spot value trade-offs.
            </div>
            <div class="pillar-chip">
              <strong>3. FILTER NOISE</strong>
              Stamp clickbait with Red Flags &amp; toss it in the Discard Tray.
            </div>
          </div>

          <div class="title-badges-row">
            ${badgeIcons}
            <div style="font-size: 12.5px; color: #3a3122;">
              <strong>Curator Profile:</strong> ${this.profile.badges.length}/3 Badges Earned
              ${this.profile.totalScore > 0 ? ` \xB7 Best Score: ${this.profile.totalScore}` : ""}
            </div>
          </div>

          <div class="week-selector">${weekButtons}</div>

          <div class="title-actions">
            <button class="btn-primary" data-start-btn>Start Briefing \u2192</button>
            <button class="btn-secondary" data-open-glossary-title>? Glossary</button>
          </div>
        </div>
      </div>
    `;
    }
    renderDeskHtml() {
      const folderDocs = this.getFolderCards();
      const deskDocs = this.currentWeek.documents.filter(
        (d) => this.cardStates.get(d.id)?.location === "desk"
      );
      const discardCount = this.currentWeek.documents.filter(
        (d) => this.cardStates.get(d.id)?.location === "discard"
      ).length;
      const hasPrimary = folderDocs.some((d) => d.category === "primary");
      const hasWire = folderDocs.some((d) => d.category === "wire");
      const hasExpert = folderDocs.some((d) => d.category === "expert");
      const hasOpEdA = folderDocs.some((d) => d.category === "oped_a");
      const hasOpEdB = folderDocs.some((d) => d.category === "oped_b");
      const balanced = hasOpEdA && hasOpEdB;
      const sec = Math.ceil(this.timeRemaining);
      const mins = Math.floor(sec / 60);
      const rem = sec % 60;
      const timerStr = `${mins}:${rem.toString().padStart(2, "0")}`;
      const tutorialBanner = this.renderTutorialBannerHtml();
      const cardsHtml = deskDocs.map((doc) => {
        const st = this.cardStates.get(doc.id);
        const focusClass = this.tutorialStep === 1 && doc.category === "primary" || this.tutorialStep === 2 && doc.id === "w1-click-1" || this.tutorialStep === 3 && (doc.category === "oped_a" || doc.category === "oped_b") ? "tutorial-focus" : "";
        const lensBlock = this.lensEnabled ? `<div class="lens-clue ${doc.credibilityLevel}"><strong>Lens:</strong> ${doc.credibilityClue}</div>` : "";
        const highlightBlock = this.highlighterEnabled ? doc.consensusNote ? `<div class="highlight-pill consensus">${doc.consensusNote}</div>` : doc.divergenceNote ? `<div class="highlight-pill divergence">${doc.divergenceNote}</div>` : `<div class="highlight-pill" style="background:#fee2e2;color:#7f1d1d;">NO VERIFIED CONSENSUS</div>` : "";
        return `
          <article class="doc-card ${this.activeTool === "stamp" ? "stamp-mode" : ""} ${focusClass}" data-card-id="${doc.id}">
            <div class="doc-card-top">
              <button class="source-badge cat-${doc.category}" data-term-cat="${doc.category}" title="Click to define ${doc.categoryLabel}">
                ${doc.categoryLabel} ?
              </button>
              <span class="doc-date">${doc.date}</span>
            </div>
            <h3 class="doc-headline">${doc.headline}</h3>
            <div class="doc-outlet">${doc.outlet}</div>
            <p class="doc-excerpt">${doc.excerpt}</p>
            ${lensBlock}
            ${highlightBlock}
            ${st.redFlagged ? `<div class="red-flag-stamp-mark">RED FLAG</div>` : ""}
            <div class="doc-actions">
              <button class="card-btn btn-file" data-act-file="${doc.id}">+ File</button>
              <button class="card-btn btn-flag ${st.redFlagged ? "flagged" : ""}" data-act-flag="${doc.id}">
                ${st.redFlagged ? "Flagged" : "Red Flag"}
              </button>
              <button class="card-btn btn-trash" data-act-discard="${doc.id}">Discard</button>
            </div>
          </article>
        `;
      }).join("");
      const slotsHtml = Array.from({ length: 5 }, (_, idx) => {
        const doc = this.currentWeek.documents.find((d) => {
          const st = this.cardStates.get(d.id);
          return st?.location === "folder" && st.slotIndex === idx;
        });
        if (!doc) {
          return `
          <div class="folder-slot">
            <span class="slot-empty-label">SLOT ${idx + 1} \xB7 Drop or click + File</span>
          </div>
        `;
        }
        return `
        <div class="folder-slot filled">
          <div class="slot-card-info">
            <span class="source-badge cat-${doc.category}" data-term-cat="${doc.category}">${doc.categoryLabel}</span>
            <div class="slot-card-headline">${doc.headline}</div>
          </div>
          <button class="slot-remove-btn" data-act-return="${doc.id}" title="Return to desk">\u2715</button>
        </div>
      `;
      }).join("");
      const hasLens = this.currentWeek.unlockedTools.includes("lens");
      const hasHigh = this.currentWeek.unlockedTools.includes("highlighter");
      return `
      <header class="hud-bar">
        <div class="hud-left">
          <span class="hud-week-badge">${this.currentWeek.topicTag}</span>
          <h2 class="hud-title">${this.currentWeek.title}</h2>
        </div>

        <div class="hud-center">
          <div class="hud-timer ${sec <= 15 ? "urgent" : ""}" data-hud-timer>${timerStr}</div>
          <div class="hud-triangulation-mini" title="Triangulation Checklist">
            <span class="tri-pip ${hasPrimary ? "filled" : ""}">PRIM</span>
            <span class="tri-pip ${hasWire ? "filled" : ""}">WIRE</span>
            <span class="tri-pip ${hasExpert ? "filled" : ""}">EXPT</span>
            <span class="tri-pip ${balanced ? "balanced" : hasOpEdA ? "filled" : ""}">OP-A</span>
            <span class="tri-pip ${balanced ? "balanced" : hasOpEdB ? "filled" : ""}">OP-B</span>
          </div>
        </div>

        <div class="hud-right">
          <button class="hud-icon-btn" data-open-glossary title="Glossary (G)">? Terms</button>
          <button class="hud-icon-btn" data-toggle-mute title="Mute/Unmute (M)">${this.audio.isMuted() ? "MUTED" : "SOUND"}</button>
          <button class="btn-submit" data-submit-briefing ${folderDocs.length === 0 ? "disabled" : ""}>
            Submit (${folderDocs.length}/5)
          </button>
        </div>
      </header>

      ${tutorialBanner}

      <main class="desk-workspace">
        <section class="desk-inbox-panel">
          <div class="panel-header">
            <span class="panel-title">Incoming Wire Stack (${deskDocs.length})</span>
            <span class="panel-hint">Drag cards or use buttons \xB7 Click badges for definitions</span>
          </div>
          <div class="cards-grid">
            ${cardsHtml || `<div style="color:#e5dfd1;padding:24px;text-align:center;grid-column:1/-1;">All documents sorted! Review your Briefing Folder and click <strong>Submit</strong>.</div>`}
          </div>
        </section>

        <aside class="desk-right-col">
          <section class="briefing-folder ${this.tutorialStep === 1 ? "tutorial-focus" : ""}" data-drop-folder>
            <div class="folder-header">
              <h3 class="folder-title">Weekly Briefing Folder</h3>
              <span class="folder-count">${folderDocs.length} / 5</span>
            </div>
            <div class="folder-slots">${slotsHtml}</div>
          </section>

          <div class="tools-discard-row">
            <div class="editorial-tools-tray">
              <button class="tool-btn ${this.activeTool === "stamp" ? "active" : ""}" data-tool="stamp" title="Stamp suspicious clickbait (1)">
                <img src="assets/sprites/red_flag_stamp.png" alt="Red Flag Stamp" />
                <span>Stamp</span>
              </button>
              <button class="tool-btn ${this.lensEnabled ? "active" : ""} ${hasLens ? "" : "locked"}" data-tool="lens" title="Credibility Lens (2)">
                <img src="assets/sprites/tool_lens.png" alt="Credibility Lens" />
                <span>${hasLens ? "Lens" : "Wk 2"}</span>
              </button>
              <button class="tool-btn ${this.highlighterEnabled ? "active" : ""} ${hasHigh ? "" : "locked"}" data-tool="highlighter" title="Consensus Highlighter (3)">
                <img src="assets/sprites/tool_highlighter.png" alt="Consensus Highlighter" />
                <span>${hasHigh ? "Consensus" : "Wk 3"}</span>
              </button>
            </div>

            <button class="discard-tray" data-drop-discard data-open-discard title="Drop clickbait here or click to inspect discarded items">
              <span>DISCARD TRAY</span>
              <strong style="font-size:14px;margin-top:2px;">${discardCount} Filtered</strong>
            </button>
          </div>
        </aside>
      </main>
    `;
    }
    renderTutorialBannerHtml() {
      if (this.tutorialStep === 0) return "";
      const steps = {
        1: {
          tag: "STEP 1 OF 3 \xB7 PRIMARY SOURCE",
          text: 'Start with raw facts! Click "+ File" (or drag) the highlighted Primary Source ("Metro Transit Authority FY26 Capital Budget") into your Briefing Folder.'
        },
        2: {
          tag: "STEP 2 OF 3 \xB7 RED FLAG CLICKBAIT",
          text: 'Spot the panic headline ("SHOCKING LEAK..."). Click "Red Flag" to warn readers, then click "Discard" (or drag it to the Discard Tray) to keep it out of your folder.'
        },
        3: {
          tag: "STEP 3 OF 3 \xB7 INTELLECTUAL BALANCE",
          text: "Fair briefings show how reasonable people weigh trade-offs. File BOTH highlighted Op-Ed cards (View A & View B) to earn Intellectual Balance!"
        }
      };
      const info = steps[this.tutorialStep];
      if (!info) return "";
      return `
      <div class="tutorial-banner">
        <div class="tutorial-text">
          <span class="tutorial-step-tag">${info.tag}</span>
          ${info.text}
        </div>
        <button class="tutorial-skip-btn" data-skip-tutorial>Skip Guide</button>
      </div>
    `;
    }
    renderModalHtml(modal) {
      if (modal.kind === "glossary") {
        const items = GLOSSARY_TERMS.map(
          (t) => `
          <div class="glossary-item">
            <div class="glossary-term-head">
              <span class="glossary-dot" style="background:${t.color};"></span>
              <span>${t.term}</span>
            </div>
            <div style="font-size:12.5px;line-height:1.4;color:#2f3846;">${t.plainExplanation}</div>
            <div class="glossary-tip">Real-life tip: ${t.realLifeTip}</div>
          </div>
        `
        ).join("");
        return `
        <div class="modal-backdrop" data-modal-backdrop>
          <div class="modal-card">
            <div class="modal-header">
              <div>
                <div class="modal-badge">${modal.badge ?? "GLOSSARY"}</div>
                <h2 class="modal-title">${modal.title}</h2>
              </div>
              <button class="btn-secondary" data-close-modal>Close</button>
            </div>
            <div class="glossary-grid">${items}</div>
            <div style="text-align:right;">
              <button class="btn-primary" data-close-modal>Back to Desk</button>
            </div>
          </div>
        </div>
      `;
      }
      if (modal.kind === "discard_review") {
        const discarded = this.currentWeek.documents.filter(
          (d) => this.cardStates.get(d.id)?.location === "discard"
        );
        const rows = discarded.length === 0 ? `<p class="modal-body">No documents discarded yet. Drag or click Discard on sensational clickbait to filter it out.</p>` : discarded.map(
          (d) => `
              <div class="review-row ${d.isClickbait ? "good" : "warn"}" style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                <div>
                  <strong>${d.headline}</strong>
                  <div style="font-size:11.5px;color:#4b5563;">${d.outlet} \xB7 ${d.categoryLabel}</div>
                </div>
                <button class="btn-secondary" style="min-height:36px;padding:4px 10px;" data-restore-card="${d.id}">Restore</button>
              </div>
            `
        ).join("");
        return `
        <div class="modal-backdrop" data-modal-backdrop>
          <div class="modal-card">
            <div class="modal-header">
              <div>
                <div class="modal-badge">${modal.badge ?? "DISCARD TRAY"}</div>
                <h2 class="modal-title">${modal.title}</h2>
              </div>
              <button class="btn-secondary" data-close-modal>Close</button>
            </div>
            <div class="review-list">${rows}</div>
          </div>
        </div>
      `;
      }
      return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card">
          <div class="modal-header">
            <div>
              ${modal.badge ? `<div class="modal-badge">${modal.badge}</div>` : ""}
              <h2 class="modal-title">${modal.title}</h2>
            </div>
            ${modal.toolIcon ? `<img class="modal-tool-preview" src="${modal.toolIcon}" alt="" />` : ""}
          </div>
          ${modal.body ? `<p class="modal-body">${modal.body}</p>` : ""}
          ${modal.tip ? `<div class="modal-tip-box">${modal.tip}</div>` : ""}
          <div style="text-align:right;">
            <button class="btn-primary" data-close-modal>Got It \u2192</button>
          </div>
        </div>
      </div>
    `;
    }
    renderReviewModalHtml(res) {
      const allBadges = ["clarity", "balance", "factchecker"];
      const badgesHtml = allBadges.map((id) => {
        const earned = res.badgesEarned.includes(id);
        return `
          <div class="earned-badge-card ${earned ? "" : "unearned"}">
            <img src="${BADGE_META[id].icon}" alt="${BADGE_META[id].name}" />
            <div>
              <strong style="display:block;font-size:13px;">${BADGE_META[id].name}</strong>
              <span style="font-size:11px;color:#4b5563;">${earned ? "Earned!" : "Try next run"}</span>
            </div>
          </div>
        `;
      }).join("");
      const feedbackRows = res.feedbackItems.slice(0, 6).map(
        (f) => `
          <div class="review-row ${f.outcome}">
            <strong>[${f.categoryLabel}]</strong> ${f.headline}
            <div style="font-size:11.5px;color:#374151;margin-top:2px;">${f.detail}</div>
          </div>
        `
      ).join("");
      const hasNext = this.currentWeek.weekNumber < WEEKS.length;
      return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <div>
              <div class="modal-badge">${res.triangulated ? "TRIANGULATED BRIEFING!" : `WEEK ${res.weekNumber} REVIEW`}</div>
              <h2 class="modal-title">${this.currentWeek.title} \u2014 Edition Published</h2>
            </div>
            <div style="text-align:right;">
              <div style="font-family:EditorialMono,monospace;font-size:11px;color:#5b6472;">SCORE</div>
              <div style="font-family:EditorialMono,monospace;font-size:22px;color:#1b3049;">${res.totalScore}</div>
            </div>
          </div>

          <div class="review-scores-grid">
            <div class="score-tile">
              <div class="score-tile-label">Clarity</div>
              <div class="score-tile-val">${res.clarityScore}%</div>
            </div>
            <div class="score-tile">
              <div class="score-tile-label">Intel. Balance</div>
              <div class="score-tile-val">${res.balanceScore}%</div>
            </div>
            <div class="score-tile">
              <div class="score-tile-label">Clickbait Filtered</div>
              <div class="score-tile-val">${res.clickbaitFiltered}/${res.totalClickbait}</div>
            </div>
          </div>

          <div class="badges-earned-row">${badgesHtml}</div>

          <div class="synthesis-box">
            <div class="synthesis-col consensus">
              <strong>CONSENSUS \xB7 SHARED FACTS</strong>
              ${this.currentWeek.consensusSummary}
            </div>
            <div class="synthesis-col divergence">
              <strong>DIVERGENCE \xB7 PERSPECTIVES</strong>
              ${this.currentWeek.divergenceSummary}
            </div>
          </div>

          <div class="review-list">${feedbackRows}</div>

          <div class="title-actions">
            <button class="btn-secondary" data-retry-week>Retry Week</button>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn-secondary" data-back-title>Main Desk</button>
              ${hasNext ? `<button class="btn-primary" data-next-week>Next: Week ${this.currentWeek.weekNumber + 1} \u2192</button>` : `<button class="btn-primary" data-back-title>Finish Season \u2713</button>`}
            </div>
          </div>
        </div>
      </div>
    `;
    }
    wireTitleEvents() {
      this.appEl.querySelector("[data-start-btn]")?.addEventListener("click", () => {
        this.startWeek(this.selectedWeekNum);
      });
      this.appEl.querySelectorAll("[data-select-week]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const wk = Number(btn.dataset.selectWeek);
          if (wk <= this.profile.highestWeekUnlocked) {
            this.selectedWeekNum = wk;
            this.audio.unlockAndStartBgm();
            this.audio.play("pickup", { volume: 0.45 });
            this.render();
          }
        });
      });
      this.appEl.querySelector("[data-open-glossary-title]")?.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.screen = "playing";
        this.startWeek(this.selectedWeekNum);
        this.openGlossary();
      });
    }
    wireDeskEvents() {
      this.appEl.querySelectorAll("[data-card-id]").forEach((cardEl) => {
        const id = cardEl.dataset.cardId;
        cardEl.addEventListener("pointerdown", (e) => {
          if (this.activeTool === "stamp") {
            e.preventDefault();
            this.toggleRedFlag(id, e.clientX, e.clientY);
            return;
          }
          this.startCardDrag(e, id, cardEl);
        });
      });
      this.appEl.querySelectorAll("[data-act-file]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.fileCard(btn.dataset.actFile, e.clientX, e.clientY);
        });
      });
      this.appEl.querySelectorAll("[data-act-flag]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.toggleRedFlag(btn.dataset.actFlag, e.clientX, e.clientY);
        });
      });
      this.appEl.querySelectorAll("[data-act-discard]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.discardCard(btn.dataset.actDiscard, e.clientX, e.clientY);
        });
      });
      this.appEl.querySelectorAll("[data-act-return]").forEach((btn) => {
        btn.addEventListener("click", () => this.returnCardToDesk(btn.dataset.actReturn));
      });
      this.appEl.querySelectorAll("[data-term-cat]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.openTermPopup(btn.dataset.termCat);
        });
      });
      this.appEl.querySelectorAll("[data-tool]").forEach((btn) => {
        btn.addEventListener("click", () => this.toggleTool(btn.dataset.tool));
      });
      this.appEl.querySelector("[data-open-glossary]")?.addEventListener("click", () => {
        this.openGlossary();
      });
      this.appEl.querySelector("[data-toggle-mute]")?.addEventListener("click", () => {
        this.audio.toggleMute();
        this.render();
      });
      this.appEl.querySelector("[data-submit-briefing]")?.addEventListener("click", () => {
        this.submitBriefing();
      });
      this.appEl.querySelector("[data-open-discard]")?.addEventListener("click", () => {
        this.openDiscardRecovery();
      });
      this.appEl.querySelector("[data-skip-tutorial]")?.addEventListener("click", () => {
        this.tutorialStep = 0;
        this.profile.tutorialCompleted = true;
        void saveProfile(this.profile);
        this.render();
      });
      this.appEl.querySelectorAll("[data-close-modal]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.activeModal = null;
          this.render();
        });
      });
      this.appEl.querySelectorAll("[data-restore-card]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.returnCardToDesk(btn.dataset.restoreCard);
          this.activeModal = null;
          this.render();
        });
      });
    }
    wireReviewEvents() {
      this.appEl.querySelector("[data-retry-week]")?.addEventListener("click", () => {
        this.startWeek(this.currentWeek.weekNumber);
      });
      this.appEl.querySelector("[data-next-week]")?.addEventListener("click", () => {
        this.startWeek(this.currentWeek.weekNumber + 1);
      });
      this.appEl.querySelectorAll("[data-back-title]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.screen = "title";
          this.render();
        });
      });
    }
    getSnapshot() {
      let folderCount = 0;
      let discardCount = 0;
      let redFlaggedCount = 0;
      for (const st of this.cardStates.values()) {
        if (st.location === "folder") folderCount++;
        if (st.location === "discard") discardCount++;
        if (st.redFlagged) redFlaggedCount++;
      }
      return {
        screen: this.screen,
        weekNumber: this.currentWeek.weekNumber,
        score: this.sessionScore,
        lives: 3,
        timeRemaining: Math.round(this.timeRemaining * 10) / 10,
        folderCount,
        discardCount,
        redFlaggedCount,
        activeTool: this.activeTool,
        tutorialStep: this.tutorialStep,
        paused: this.paused,
        badges: [...this.profile.badges],
        player: { x: 0, y: 0, role: "News Curator" }
      };
    }
    registerWindowHandle() {
      const self = this;
      const handle = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
          self.deskCanvas.render();
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startWeek(weekNum) {
          self.startWeek(weekNum);
        },
        submitBriefing() {
          self.submitBriefing();
        }
      };
      window.game = handle;
    }
    dispose() {
      cancelAnimationFrame(this.rafId);
      this.unsubAutoSave?.();
      this.deskCanvas.dispose();
      this.audio.dispose();
    }
  };
  var canvasEl = document.getElementById("desk-canvas");
  var appEl = document.getElementById("app");
  if (canvasEl && appEl) {
    const game = new SignalBriefingGame(canvasEl, appEl);
    void game.init();
  }
})();
/*! Bundled license information:

gsap/gsap-core.js:
  (*!
   * GSAP 3.15.1
   * https://gsap.com
   *
   * @license Copyright 2008-2026, GreenSock. All rights reserved.
   * Subject to the terms at https://gsap.com/standard-license
   * @author: Jack Doyle, jack@greensock.com
  *)

gsap/CSSPlugin.js:
  (*!
   * CSSPlugin 3.15.1
   * https://gsap.com
   *
   * Copyright 2008-2026, GreenSock. All rights reserved.
   * Subject to the terms at https://gsap.com/standard-license
   * @author: Jack Doyle, jack@greensock.com
  *)
*/
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9nc2FwL2dzYXAtY29yZS5qcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2dzYXAvQ1NTUGx1Z2luLmpzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZ3NhcC9pbmRleC5qcyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9jYW52YXMudHMiLCAiLi4vc3JjL2RhdGEvZ2xvc3NhcnkudHMiLCAiLi4vc3JjL2RhdGEvd2Vla3MudHMiLCAiLi4vc3JjL3Njb3JpbmcudHMiLCAiLi4vc3JjL3N0b3JhZ2UudHMiLCAiLi4vc3JjL21haW4udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImZ1bmN0aW9uIF9hc3NlcnRUaGlzSW5pdGlhbGl6ZWQoc2VsZikgeyBpZiAoc2VsZiA9PT0gdm9pZCAwKSB7IHRocm93IG5ldyBSZWZlcmVuY2VFcnJvcihcInRoaXMgaGFzbid0IGJlZW4gaW5pdGlhbGlzZWQgLSBzdXBlcigpIGhhc24ndCBiZWVuIGNhbGxlZFwiKTsgfSByZXR1cm4gc2VsZjsgfVxuXG5mdW5jdGlvbiBfaW5oZXJpdHNMb29zZShzdWJDbGFzcywgc3VwZXJDbGFzcykgeyBzdWJDbGFzcy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKHN1cGVyQ2xhc3MucHJvdG90eXBlKTsgc3ViQ2xhc3MucHJvdG90eXBlLmNvbnN0cnVjdG9yID0gc3ViQ2xhc3M7IHN1YkNsYXNzLl9fcHJvdG9fXyA9IHN1cGVyQ2xhc3M7IH1cblxuLyohXG4gKiBHU0FQIDMuMTUuMVxuICogaHR0cHM6Ly9nc2FwLmNvbVxuICpcbiAqIEBsaWNlbnNlIENvcHlyaWdodCAyMDA4LTIwMjYsIEdyZWVuU29jay4gQWxsIHJpZ2h0cyByZXNlcnZlZC5cbiAqIFN1YmplY3QgdG8gdGhlIHRlcm1zIGF0IGh0dHBzOi8vZ3NhcC5jb20vc3RhbmRhcmQtbGljZW5zZVxuICogQGF1dGhvcjogSmFjayBEb3lsZSwgamFja0BncmVlbnNvY2suY29tXG4qL1xuXG4vKiBlc2xpbnQtZGlzYWJsZSAqL1xudmFyIF9jb25maWcgPSB7XG4gIGF1dG9TbGVlcDogMTIwLFxuICBmb3JjZTNEOiBcImF1dG9cIixcbiAgbnVsbFRhcmdldFdhcm46IDEsXG4gIHVuaXRzOiB7XG4gICAgbGluZUhlaWdodDogXCJcIlxuICB9XG59LFxuICAgIF9kZWZhdWx0cyA9IHtcbiAgZHVyYXRpb246IC41LFxuICBvdmVyd3JpdGU6IGZhbHNlLFxuICBkZWxheTogMFxufSxcbiAgICBfc3VwcHJlc3NPdmVyd3JpdGVzLFxuICAgIF9yZXZlcnRpbmcsXG4gICAgX2NvbnRleHQsXG4gICAgX2JpZ051bSA9IDFlOCxcbiAgICBfdGlueU51bSA9IDEgLyBfYmlnTnVtLFxuICAgIF8yUEkgPSBNYXRoLlBJICogMixcbiAgICBfSEFMRl9QSSA9IF8yUEkgLyA0LFxuICAgIF9nc0lEID0gMCxcbiAgICBfc3FydCA9IE1hdGguc3FydCxcbiAgICBfY29zID0gTWF0aC5jb3MsXG4gICAgX3NpbiA9IE1hdGguc2luLFxuICAgIF9pc1N0cmluZyA9IGZ1bmN0aW9uIF9pc1N0cmluZyh2YWx1ZSkge1xuICByZXR1cm4gdHlwZW9mIHZhbHVlID09PSBcInN0cmluZ1wiO1xufSxcbiAgICBfaXNGdW5jdGlvbiA9IGZ1bmN0aW9uIF9pc0Z1bmN0aW9uKHZhbHVlKSB7XG4gIHJldHVybiB0eXBlb2YgdmFsdWUgPT09IFwiZnVuY3Rpb25cIjtcbn0sXG4gICAgX2lzTnVtYmVyID0gZnVuY3Rpb24gX2lzTnVtYmVyKHZhbHVlKSB7XG4gIHJldHVybiB0eXBlb2YgdmFsdWUgPT09IFwibnVtYmVyXCI7XG59LFxuICAgIF9pc1VuZGVmaW5lZCA9IGZ1bmN0aW9uIF9pc1VuZGVmaW5lZCh2YWx1ZSkge1xuICByZXR1cm4gdHlwZW9mIHZhbHVlID09PSBcInVuZGVmaW5lZFwiO1xufSxcbiAgICBfaXNPYmplY3QgPSBmdW5jdGlvbiBfaXNPYmplY3QodmFsdWUpIHtcbiAgcmV0dXJuIHR5cGVvZiB2YWx1ZSA9PT0gXCJvYmplY3RcIjtcbn0sXG4gICAgX2lzTm90RmFsc2UgPSBmdW5jdGlvbiBfaXNOb3RGYWxzZSh2YWx1ZSkge1xuICByZXR1cm4gdmFsdWUgIT09IGZhbHNlO1xufSxcbiAgICBfd2luZG93RXhpc3RzID0gZnVuY3Rpb24gX3dpbmRvd0V4aXN0cygpIHtcbiAgcmV0dXJuIHR5cGVvZiB3aW5kb3cgIT09IFwidW5kZWZpbmVkXCI7XG59LFxuICAgIF9pc0Z1bmNPclN0cmluZyA9IGZ1bmN0aW9uIF9pc0Z1bmNPclN0cmluZyh2YWx1ZSkge1xuICByZXR1cm4gX2lzRnVuY3Rpb24odmFsdWUpIHx8IF9pc1N0cmluZyh2YWx1ZSk7XG59LFxuICAgIF9pc1R5cGVkQXJyYXkgPSB0eXBlb2YgQXJyYXlCdWZmZXIgPT09IFwiZnVuY3Rpb25cIiAmJiBBcnJheUJ1ZmZlci5pc1ZpZXcgfHwgZnVuY3Rpb24gKCkge30sXG4gICAgLy8gbm90ZTogSUUxMCBoYXMgQXJyYXlCdWZmZXIsIGJ1dCBOT1QgQXJyYXlCdWZmZXIuaXNWaWV3KCkuXG5faXNBcnJheSA9IEFycmF5LmlzQXJyYXksXG4gICAgX3JhbmRvbUV4cCA9IC9yYW5kb21cXChbXildK1xcKS9nLFxuICAgIF9jb21tYURlbGltRXhwID0gLyxcXHMqL2csXG4gICAgX3N0cmljdE51bUV4cCA9IC8oPzotP1xcLj9cXGR8XFwuKSsvZ2ksXG4gICAgLy9vbmx5IG51bWJlcnMgKGluY2x1ZGluZyBuZWdhdGl2ZXMgYW5kIGRlY2ltYWxzKSBidXQgTk9UIHJlbGF0aXZlIHZhbHVlcy5cbl9udW1FeHAgPSAvWy0rPS5dKlxcZCtbLmVcXC0rXSpcXGQqW2VcXC0rXSpcXGQqL2csXG4gICAgLy9maW5kcyBhbnkgbnVtYmVycywgaW5jbHVkaW5nIG9uZXMgdGhhdCBzdGFydCB3aXRoICs9IG9yIC09LCBuZWdhdGl2ZSBudW1iZXJzLCBhbmQgb25lcyBpbiBzY2llbnRpZmljIG5vdGF0aW9uIGxpa2UgMWUtOC5cbl9udW1XaXRoVW5pdEV4cCA9IC9bLSs9Ll0qXFxkK1suZS1dKlxcZCpbYS16JV0qL2csXG4gICAgX2NvbXBsZXhTdHJpbmdOdW1FeHAgPSAvWy0rPS5dKlxcZCtcXC4/XFxkKig/OmUtfGVcXCspP1xcZCovZ2ksXG4gICAgLy9kdXBsaWNhdGUgc28gdGhhdCB3aGlsZSB3ZSdyZSBsb29waW5nIHRocm91Z2ggbWF0Y2hlcyBmcm9tIGV4ZWMoKSwgaXQgZG9lc24ndCBjb250YW1pbmF0ZSB0aGUgbGFzdEluZGV4IG9mIF9udW1FeHAgd2hpY2ggd2UgdXNlIHRvIHNlYXJjaCBmb3IgY29sb3JzIHRvby5cbl9yZWxFeHAgPSAvWystXT0tP1suXFxkXSsvLFxuICAgIF9kZWxpbWl0ZWRWYWx1ZUV4cCA9IC9bXiwnXCJcXFtcXF1cXHNdKy9naSxcbiAgICAvLyBwcmV2aW91c2x5IC9bI1xcLSsuXSpcXGJbYS16XFxkXFwtPSslLl0rL2dpIGJ1dCBkaWRuJ3QgY2F0Y2ggc3BlY2lhbCBjaGFyYWN0ZXJzLlxuX3VuaXRFeHAgPSAvXlsrXFwtPWVcXHNcXGRdKlxcZCtbLlxcZF0qKFthLXpdKnwlKVxccyokL2ksXG4gICAgX2dsb2JhbFRpbWVsaW5lLFxuICAgIF93aW4sXG4gICAgX2NvcmVJbml0dGVkLFxuICAgIF9kb2MsXG4gICAgX2dsb2JhbHMgPSB7fSxcbiAgICBfaW5zdGFsbFNjb3BlID0ge30sXG4gICAgX2NvcmVSZWFkeSxcbiAgICBfaW5zdGFsbCA9IGZ1bmN0aW9uIF9pbnN0YWxsKHNjb3BlKSB7XG4gIHJldHVybiAoX2luc3RhbGxTY29wZSA9IF9tZXJnZShzY29wZSwgX2dsb2JhbHMpKSAmJiBnc2FwO1xufSxcbiAgICBfbWlzc2luZ1BsdWdpbiA9IGZ1bmN0aW9uIF9taXNzaW5nUGx1Z2luKHByb3BlcnR5LCB2YWx1ZSkge1xuICByZXR1cm4gY29uc29sZS53YXJuKFwiSW52YWxpZCBwcm9wZXJ0eVwiLCBwcm9wZXJ0eSwgXCJzZXQgdG9cIiwgdmFsdWUsIFwiTWlzc2luZyBwbHVnaW4/IGdzYXAucmVnaXN0ZXJQbHVnaW4oKVwiKTtcbn0sXG4gICAgX3dhcm4gPSBmdW5jdGlvbiBfd2FybihtZXNzYWdlLCBzdXBwcmVzcykge1xuICByZXR1cm4gIXN1cHByZXNzICYmIGNvbnNvbGUud2FybihtZXNzYWdlKTtcbn0sXG4gICAgX2FkZEdsb2JhbCA9IGZ1bmN0aW9uIF9hZGRHbG9iYWwobmFtZSwgb2JqKSB7XG4gIHJldHVybiBuYW1lICYmIChfZ2xvYmFsc1tuYW1lXSA9IG9iaikgJiYgX2luc3RhbGxTY29wZSAmJiAoX2luc3RhbGxTY29wZVtuYW1lXSA9IG9iaikgfHwgX2dsb2JhbHM7XG59LFxuICAgIF9lbXB0eUZ1bmMgPSBmdW5jdGlvbiBfZW1wdHlGdW5jKCkge1xuICByZXR1cm4gMDtcbn0sXG4gICAgX3N0YXJ0QXRSZXZlcnRDb25maWcgPSB7XG4gIHN1cHByZXNzRXZlbnRzOiB0cnVlLFxuICBpc1N0YXJ0OiB0cnVlLFxuICBraWxsOiBmYWxzZVxufSxcbiAgICBfcmV2ZXJ0Q29uZmlnTm9LaWxsID0ge1xuICBzdXBwcmVzc0V2ZW50czogdHJ1ZSxcbiAga2lsbDogZmFsc2Vcbn0sXG4gICAgX3JldmVydENvbmZpZyA9IHtcbiAgc3VwcHJlc3NFdmVudHM6IHRydWVcbn0sXG4gICAgX3Jlc2VydmVkUHJvcHMgPSB7fSxcbiAgICBfbGF6eVR3ZWVucyA9IFtdLFxuICAgIF9sYXp5TG9va3VwID0ge30sXG4gICAgX2xhc3RSZW5kZXJlZEZyYW1lLFxuICAgIF9wbHVnaW5zID0ge30sXG4gICAgX2VmZmVjdHMgPSB7fSxcbiAgICBfbmV4dEdDRnJhbWUgPSAzMCxcbiAgICBfaGFybmVzc1BsdWdpbnMgPSBbXSxcbiAgICBfY2FsbGJhY2tOYW1lcyA9IFwiXCIsXG4gICAgX2hhcm5lc3MgPSBmdW5jdGlvbiBfaGFybmVzcyh0YXJnZXRzKSB7XG4gIHZhciB0YXJnZXQgPSB0YXJnZXRzWzBdLFxuICAgICAgaGFybmVzc1BsdWdpbixcbiAgICAgIGk7XG4gIF9pc09iamVjdCh0YXJnZXQpIHx8IF9pc0Z1bmN0aW9uKHRhcmdldCkgfHwgKHRhcmdldHMgPSBbdGFyZ2V0c10pO1xuXG4gIGlmICghKGhhcm5lc3NQbHVnaW4gPSAodGFyZ2V0Ll9nc2FwIHx8IHt9KS5oYXJuZXNzKSkge1xuICAgIC8vIGZpbmQgdGhlIGZpcnN0IHRhcmdldCB3aXRoIGEgaGFybmVzcy4gV2UgYXNzdW1lIHRhcmdldHMgcGFzc2VkIGludG8gYW4gYW5pbWF0aW9uIHdpbGwgYmUgb2Ygc2ltaWxhciB0eXBlLCBtZWFuaW5nIHRoZSBzYW1lIGtpbmQgb2YgaGFybmVzcyBjYW4gYmUgdXNlZCBmb3IgdGhlbSBhbGwgKHBlcmZvcm1hbmNlIG9wdGltaXphdGlvbilcbiAgICBpID0gX2hhcm5lc3NQbHVnaW5zLmxlbmd0aDtcblxuICAgIHdoaWxlIChpLS0gJiYgIV9oYXJuZXNzUGx1Z2luc1tpXS50YXJnZXRUZXN0KHRhcmdldCkpIHt9XG5cbiAgICBoYXJuZXNzUGx1Z2luID0gX2hhcm5lc3NQbHVnaW5zW2ldO1xuICB9XG5cbiAgaSA9IHRhcmdldHMubGVuZ3RoO1xuXG4gIHdoaWxlIChpLS0pIHtcbiAgICB0YXJnZXRzW2ldICYmICh0YXJnZXRzW2ldLl9nc2FwIHx8ICh0YXJnZXRzW2ldLl9nc2FwID0gbmV3IEdTQ2FjaGUodGFyZ2V0c1tpXSwgaGFybmVzc1BsdWdpbikpKSB8fCB0YXJnZXRzLnNwbGljZShpLCAxKTtcbiAgfVxuXG4gIHJldHVybiB0YXJnZXRzO1xufSxcbiAgICBfZ2V0Q2FjaGUgPSBmdW5jdGlvbiBfZ2V0Q2FjaGUodGFyZ2V0KSB7XG4gIHJldHVybiB0YXJnZXQuX2dzYXAgfHwgX2hhcm5lc3ModG9BcnJheSh0YXJnZXQpKVswXS5fZ3NhcDtcbn0sXG4gICAgX2dldFByb3BlcnR5ID0gZnVuY3Rpb24gX2dldFByb3BlcnR5KHRhcmdldCwgcHJvcGVydHksIHYpIHtcbiAgcmV0dXJuICh2ID0gdGFyZ2V0W3Byb3BlcnR5XSkgJiYgX2lzRnVuY3Rpb24odikgPyB0YXJnZXRbcHJvcGVydHldKCkgOiBfaXNVbmRlZmluZWQodikgJiYgdGFyZ2V0LmdldEF0dHJpYnV0ZSAmJiB0YXJnZXQuZ2V0QXR0cmlidXRlKHByb3BlcnR5KSB8fCB2O1xufSxcbiAgICBfZm9yRWFjaE5hbWUgPSBmdW5jdGlvbiBfZm9yRWFjaE5hbWUobmFtZXMsIGZ1bmMpIHtcbiAgcmV0dXJuIChuYW1lcyA9IG5hbWVzLnNwbGl0KFwiLFwiKSkuZm9yRWFjaChmdW5jKSB8fCBuYW1lcztcbn0sXG4gICAgLy9zcGxpdCBhIGNvbW1hLWRlbGltaXRlZCBsaXN0IG9mIG5hbWVzIGludG8gYW4gYXJyYXksIHRoZW4gcnVuIGEgZm9yRWFjaCgpIGZ1bmN0aW9uIGFuZCByZXR1cm4gdGhlIHNwbGl0IGFycmF5ICh0aGlzIGlzIGp1c3QgYSB3YXkgdG8gY29uc29saWRhdGUvc2hvcnRlbiBzb21lIGNvZGUpLlxuX3JvdW5kID0gZnVuY3Rpb24gX3JvdW5kKHZhbHVlKSB7XG4gIHJldHVybiBNYXRoLnJvdW5kKHZhbHVlICogMTAwMDAwKSAvIDEwMDAwMCB8fCAwO1xufSxcbiAgICBfcm91bmRQcmVjaXNlID0gZnVuY3Rpb24gX3JvdW5kUHJlY2lzZSh2YWx1ZSkge1xuICByZXR1cm4gTWF0aC5yb3VuZCh2YWx1ZSAqIDEwMDAwMDAwKSAvIDEwMDAwMDAwIHx8IDA7XG59LFxuICAgIC8vIGluY3JlYXNlZCBwcmVjaXNpb24gbW9zdGx5IGZvciB0aW1pbmcgdmFsdWVzLlxuX3BhcnNlUmVsYXRpdmUgPSBmdW5jdGlvbiBfcGFyc2VSZWxhdGl2ZShzdGFydCwgdmFsdWUpIHtcbiAgdmFyIG9wZXJhdG9yID0gdmFsdWUuY2hhckF0KDApLFxuICAgICAgZW5kID0gcGFyc2VGbG9hdCh2YWx1ZS5zdWJzdHIoMikpO1xuICBzdGFydCA9IHBhcnNlRmxvYXQoc3RhcnQpO1xuICByZXR1cm4gb3BlcmF0b3IgPT09IFwiK1wiID8gc3RhcnQgKyBlbmQgOiBvcGVyYXRvciA9PT0gXCItXCIgPyBzdGFydCAtIGVuZCA6IG9wZXJhdG9yID09PSBcIipcIiA/IHN0YXJ0ICogZW5kIDogc3RhcnQgLyBlbmQ7XG59LFxuICAgIF9hcnJheUNvbnRhaW5zQW55ID0gZnVuY3Rpb24gX2FycmF5Q29udGFpbnNBbnkodG9TZWFyY2gsIHRvRmluZCkge1xuICAvL3NlYXJjaGVzIG9uZSBhcnJheSB0byBmaW5kIG1hdGNoZXMgZm9yIGFueSBvZiB0aGUgaXRlbXMgaW4gdGhlIHRvRmluZCBhcnJheS4gQXMgc29vbiBhcyBvbmUgaXMgZm91bmQsIGl0IHJldHVybnMgdHJ1ZS4gSXQgZG9lcyBOT1QgcmV0dXJuIGFsbCB0aGUgbWF0Y2hlczsgaXQncyBzaW1wbHkgYSBib29sZWFuIHNlYXJjaC5cbiAgdmFyIGwgPSB0b0ZpbmQubGVuZ3RoLFxuICAgICAgaSA9IDA7XG5cbiAgZm9yICg7IHRvU2VhcmNoLmluZGV4T2YodG9GaW5kW2ldKSA8IDAgJiYgKytpIDwgbDspIHt9XG5cbiAgcmV0dXJuIGkgPCBsO1xufSxcbiAgICBfbGF6eVJlbmRlciA9IGZ1bmN0aW9uIF9sYXp5UmVuZGVyKCkge1xuICB2YXIgbCA9IF9sYXp5VHdlZW5zLmxlbmd0aCxcbiAgICAgIGEgPSBfbGF6eVR3ZWVucy5zbGljZSgwKSxcbiAgICAgIGksXG4gICAgICB0d2VlbjtcblxuICBfbGF6eUxvb2t1cCA9IHt9O1xuICBfbGF6eVR3ZWVucy5sZW5ndGggPSAwO1xuXG4gIGZvciAoaSA9IDA7IGkgPCBsOyBpKyspIHtcbiAgICB0d2VlbiA9IGFbaV07XG4gICAgdHdlZW4gJiYgdHdlZW4uX2xhenkgJiYgKHR3ZWVuLnJlbmRlcih0d2Vlbi5fbGF6eVswXSwgdHdlZW4uX2xhenlbMV0sIHRydWUpLl9sYXp5ID0gMCk7XG4gIH1cbn0sXG4gICAgX2lzUmV2ZXJ0V29ydGh5ID0gZnVuY3Rpb24gX2lzUmV2ZXJ0V29ydGh5KGFuaW1hdGlvbikge1xuICByZXR1cm4gISEoYW5pbWF0aW9uLl9pbml0dGVkIHx8IGFuaW1hdGlvbi5fc3RhcnRBdCB8fCBhbmltYXRpb24uYWRkKTtcbn0sXG4gICAgX2xhenlTYWZlUmVuZGVyID0gZnVuY3Rpb24gX2xhenlTYWZlUmVuZGVyKGFuaW1hdGlvbiwgdGltZSwgc3VwcHJlc3NFdmVudHMsIGZvcmNlKSB7XG4gIF9sYXp5VHdlZW5zLmxlbmd0aCAmJiAhX3JldmVydGluZyAmJiBfbGF6eVJlbmRlcigpO1xuICBhbmltYXRpb24ucmVuZGVyKHRpbWUsIHN1cHByZXNzRXZlbnRzLCBmb3JjZSB8fCAhIShfcmV2ZXJ0aW5nICYmIHRpbWUgPCAwICYmIF9pc1JldmVydFdvcnRoeShhbmltYXRpb24pKSk7XG4gIF9sYXp5VHdlZW5zLmxlbmd0aCAmJiAhX3JldmVydGluZyAmJiBfbGF6eVJlbmRlcigpOyAvL2luIGNhc2UgcmVuZGVyaW5nIGNhdXNlZCBhbnkgdHdlZW5zIHRvIGxhenktaW5pdCwgd2Ugc2hvdWxkIHJlbmRlciB0aGVtIGJlY2F1c2UgdHlwaWNhbGx5IHdoZW4gc29tZW9uZSBjYWxscyBzZWVrKCkgb3IgdGltZSgpIG9yIHByb2dyZXNzKCksIHRoZXkgZXhwZWN0IGFuIGltbWVkaWF0ZSByZW5kZXIuXG59LFxuICAgIF9udW1lcmljSWZQb3NzaWJsZSA9IGZ1bmN0aW9uIF9udW1lcmljSWZQb3NzaWJsZSh2YWx1ZSkge1xuICB2YXIgbiA9IHBhcnNlRmxvYXQodmFsdWUpO1xuICByZXR1cm4gKG4gfHwgbiA9PT0gMCkgJiYgKHZhbHVlICsgXCJcIikubWF0Y2goX2RlbGltaXRlZFZhbHVlRXhwKS5sZW5ndGggPCAyID8gbiA6IF9pc1N0cmluZyh2YWx1ZSkgPyB2YWx1ZS50cmltKCkgOiB2YWx1ZTtcbn0sXG4gICAgX3Bhc3NUaHJvdWdoID0gZnVuY3Rpb24gX3Bhc3NUaHJvdWdoKHApIHtcbiAgcmV0dXJuIHA7XG59LFxuICAgIF9zZXREZWZhdWx0cyA9IGZ1bmN0aW9uIF9zZXREZWZhdWx0cyhvYmosIGRlZmF1bHRzKSB7XG4gIGZvciAodmFyIHAgaW4gZGVmYXVsdHMpIHtcbiAgICBwIGluIG9iaiB8fCAob2JqW3BdID0gZGVmYXVsdHNbcF0pO1xuICB9XG5cbiAgcmV0dXJuIG9iajtcbn0sXG4gICAgX3NldEtleWZyYW1lRGVmYXVsdHMgPSBmdW5jdGlvbiBfc2V0S2V5ZnJhbWVEZWZhdWx0cyhleGNsdWRlRHVyYXRpb24pIHtcbiAgcmV0dXJuIGZ1bmN0aW9uIChvYmosIGRlZmF1bHRzKSB7XG4gICAgZm9yICh2YXIgcCBpbiBkZWZhdWx0cykge1xuICAgICAgcCBpbiBvYmogfHwgcCA9PT0gXCJkdXJhdGlvblwiICYmIGV4Y2x1ZGVEdXJhdGlvbiB8fCBwID09PSBcImVhc2VcIiB8fCAob2JqW3BdID0gZGVmYXVsdHNbcF0pO1xuICAgIH1cbiAgfTtcbn0sXG4gICAgX21lcmdlID0gZnVuY3Rpb24gX21lcmdlKGJhc2UsIHRvTWVyZ2UpIHtcbiAgZm9yICh2YXIgcCBpbiB0b01lcmdlKSB7XG4gICAgYmFzZVtwXSA9IHRvTWVyZ2VbcF07XG4gIH1cblxuICByZXR1cm4gYmFzZTtcbn0sXG4gICAgX21lcmdlRGVlcCA9IGZ1bmN0aW9uIF9tZXJnZURlZXAoYmFzZSwgdG9NZXJnZSkge1xuICBmb3IgKHZhciBwIGluIHRvTWVyZ2UpIHtcbiAgICBwICE9PSBcIl9fcHJvdG9fX1wiICYmIHAgIT09IFwiY29uc3RydWN0b3JcIiAmJiBwICE9PSBcInByb3RvdHlwZVwiICYmIChiYXNlW3BdID0gX2lzT2JqZWN0KHRvTWVyZ2VbcF0pID8gX21lcmdlRGVlcChiYXNlW3BdIHx8IChiYXNlW3BdID0ge30pLCB0b01lcmdlW3BdKSA6IHRvTWVyZ2VbcF0pO1xuICB9XG5cbiAgcmV0dXJuIGJhc2U7XG59LFxuICAgIF9jb3B5RXhjbHVkaW5nID0gZnVuY3Rpb24gX2NvcHlFeGNsdWRpbmcob2JqLCBleGNsdWRpbmcpIHtcbiAgdmFyIGNvcHkgPSB7fSxcbiAgICAgIHA7XG5cbiAgZm9yIChwIGluIG9iaikge1xuICAgIHAgaW4gZXhjbHVkaW5nIHx8IChjb3B5W3BdID0gb2JqW3BdKTtcbiAgfVxuXG4gIHJldHVybiBjb3B5O1xufSxcbiAgICBfaW5oZXJpdERlZmF1bHRzID0gZnVuY3Rpb24gX2luaGVyaXREZWZhdWx0cyh2YXJzKSB7XG4gIHZhciBwYXJlbnQgPSB2YXJzLnBhcmVudCB8fCBfZ2xvYmFsVGltZWxpbmUsXG4gICAgICBmdW5jID0gdmFycy5rZXlmcmFtZXMgPyBfc2V0S2V5ZnJhbWVEZWZhdWx0cyhfaXNBcnJheSh2YXJzLmtleWZyYW1lcykpIDogX3NldERlZmF1bHRzO1xuXG4gIGlmIChfaXNOb3RGYWxzZSh2YXJzLmluaGVyaXQpKSB7XG4gICAgd2hpbGUgKHBhcmVudCkge1xuICAgICAgZnVuYyh2YXJzLCBwYXJlbnQudmFycy5kZWZhdWx0cyk7XG4gICAgICBwYXJlbnQgPSBwYXJlbnQucGFyZW50IHx8IHBhcmVudC5fZHA7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHZhcnM7XG59LFxuICAgIF9hcnJheXNNYXRjaCA9IGZ1bmN0aW9uIF9hcnJheXNNYXRjaChhMSwgYTIpIHtcbiAgdmFyIGkgPSBhMS5sZW5ndGgsXG4gICAgICBtYXRjaCA9IGkgPT09IGEyLmxlbmd0aDtcblxuICB3aGlsZSAobWF0Y2ggJiYgaS0tICYmIGExW2ldID09PSBhMltpXSkge31cblxuICByZXR1cm4gaSA8IDA7XG59LFxuICAgIF9hZGRMaW5rZWRMaXN0SXRlbSA9IGZ1bmN0aW9uIF9hZGRMaW5rZWRMaXN0SXRlbShwYXJlbnQsIGNoaWxkLCBmaXJzdFByb3AsIGxhc3RQcm9wLCBzb3J0QnkpIHtcbiAgaWYgKGZpcnN0UHJvcCA9PT0gdm9pZCAwKSB7XG4gICAgZmlyc3RQcm9wID0gXCJfZmlyc3RcIjtcbiAgfVxuXG4gIGlmIChsYXN0UHJvcCA9PT0gdm9pZCAwKSB7XG4gICAgbGFzdFByb3AgPSBcIl9sYXN0XCI7XG4gIH1cblxuICB2YXIgcHJldiA9IHBhcmVudFtsYXN0UHJvcF0sXG4gICAgICB0O1xuXG4gIGlmIChzb3J0QnkpIHtcbiAgICB0ID0gY2hpbGRbc29ydEJ5XTtcblxuICAgIHdoaWxlIChwcmV2ICYmIHByZXZbc29ydEJ5XSA+IHQpIHtcbiAgICAgIHByZXYgPSBwcmV2Ll9wcmV2O1xuICAgIH1cbiAgfVxuXG4gIGlmIChwcmV2KSB7XG4gICAgY2hpbGQuX25leHQgPSBwcmV2Ll9uZXh0O1xuICAgIHByZXYuX25leHQgPSBjaGlsZDtcbiAgfSBlbHNlIHtcbiAgICBjaGlsZC5fbmV4dCA9IHBhcmVudFtmaXJzdFByb3BdO1xuICAgIHBhcmVudFtmaXJzdFByb3BdID0gY2hpbGQ7XG4gIH1cblxuICBpZiAoY2hpbGQuX25leHQpIHtcbiAgICBjaGlsZC5fbmV4dC5fcHJldiA9IGNoaWxkO1xuICB9IGVsc2Uge1xuICAgIHBhcmVudFtsYXN0UHJvcF0gPSBjaGlsZDtcbiAgfVxuXG4gIGNoaWxkLl9wcmV2ID0gcHJldjtcbiAgY2hpbGQucGFyZW50ID0gY2hpbGQuX2RwID0gcGFyZW50O1xuICByZXR1cm4gY2hpbGQ7XG59LFxuICAgIF9yZW1vdmVMaW5rZWRMaXN0SXRlbSA9IGZ1bmN0aW9uIF9yZW1vdmVMaW5rZWRMaXN0SXRlbShwYXJlbnQsIGNoaWxkLCBmaXJzdFByb3AsIGxhc3RQcm9wKSB7XG4gIGlmIChmaXJzdFByb3AgPT09IHZvaWQgMCkge1xuICAgIGZpcnN0UHJvcCA9IFwiX2ZpcnN0XCI7XG4gIH1cblxuICBpZiAobGFzdFByb3AgPT09IHZvaWQgMCkge1xuICAgIGxhc3RQcm9wID0gXCJfbGFzdFwiO1xuICB9XG5cbiAgdmFyIHByZXYgPSBjaGlsZC5fcHJldixcbiAgICAgIG5leHQgPSBjaGlsZC5fbmV4dDtcblxuICBpZiAocHJldikge1xuICAgIHByZXYuX25leHQgPSBuZXh0O1xuICB9IGVsc2UgaWYgKHBhcmVudFtmaXJzdFByb3BdID09PSBjaGlsZCkge1xuICAgIHBhcmVudFtmaXJzdFByb3BdID0gbmV4dDtcbiAgfVxuXG4gIGlmIChuZXh0KSB7XG4gICAgbmV4dC5fcHJldiA9IHByZXY7XG4gIH0gZWxzZSBpZiAocGFyZW50W2xhc3RQcm9wXSA9PT0gY2hpbGQpIHtcbiAgICBwYXJlbnRbbGFzdFByb3BdID0gcHJldjtcbiAgfVxuXG4gIGNoaWxkLl9uZXh0ID0gY2hpbGQuX3ByZXYgPSBjaGlsZC5wYXJlbnQgPSBudWxsOyAvLyBkb24ndCBkZWxldGUgdGhlIF9kcCBqdXN0IHNvIHdlIGNhbiByZXZlcnQgaWYgbmVjZXNzYXJ5LiBCdXQgcGFyZW50IHNob3VsZCBiZSBudWxsIHRvIGluZGljYXRlIHRoZSBpdGVtIGlzbid0IGluIGEgbGlua2VkIGxpc3QuXG59LFxuICAgIF9yZW1vdmVGcm9tUGFyZW50ID0gZnVuY3Rpb24gX3JlbW92ZUZyb21QYXJlbnQoY2hpbGQsIG9ubHlJZlBhcmVudEhhc0F1dG9SZW1vdmUpIHtcbiAgY2hpbGQucGFyZW50ICYmICghb25seUlmUGFyZW50SGFzQXV0b1JlbW92ZSB8fCBjaGlsZC5wYXJlbnQuYXV0b1JlbW92ZUNoaWxkcmVuKSAmJiBjaGlsZC5wYXJlbnQucmVtb3ZlICYmIGNoaWxkLnBhcmVudC5yZW1vdmUoY2hpbGQpO1xuICBjaGlsZC5fYWN0ID0gMDtcbn0sXG4gICAgX3VuY2FjaGUgPSBmdW5jdGlvbiBfdW5jYWNoZShhbmltYXRpb24sIGNoaWxkKSB7XG4gIGlmIChhbmltYXRpb24gJiYgKCFjaGlsZCB8fCBjaGlsZC5fZW5kID4gYW5pbWF0aW9uLl9kdXIgfHwgY2hpbGQuX3N0YXJ0IDwgMCkpIHtcbiAgICAvLyBwZXJmb3JtYW5jZSBvcHRpbWl6YXRpb246IGlmIGEgY2hpbGQgYW5pbWF0aW9uIGlzIHBhc3NlZCBpbiB3ZSBzaG91bGQgb25seSB1bmNhY2hlIGlmIHRoYXQgY2hpbGQgRVhURU5EUyB0aGUgYW5pbWF0aW9uIChpdHMgZW5kIHRpbWUgaXMgYmV5b25kIHRoZSBlbmQpXG4gICAgdmFyIGEgPSBhbmltYXRpb247XG5cbiAgICB3aGlsZSAoYSkge1xuICAgICAgYS5fZGlydHkgPSAxO1xuICAgICAgYSA9IGEucGFyZW50O1xuICAgIH1cbiAgfVxuXG4gIHJldHVybiBhbmltYXRpb247XG59LFxuICAgIF9yZWNhY2hlQW5jZXN0b3JzID0gZnVuY3Rpb24gX3JlY2FjaGVBbmNlc3RvcnMoYW5pbWF0aW9uKSB7XG4gIHZhciBwYXJlbnQgPSBhbmltYXRpb24ucGFyZW50O1xuXG4gIHdoaWxlIChwYXJlbnQgJiYgcGFyZW50LnBhcmVudCkge1xuICAgIC8vc29tZXRpbWVzIHdlIG11c3QgZm9yY2UgYSByZS1zb3J0IG9mIGFsbCBjaGlsZHJlbiBhbmQgdXBkYXRlIHRoZSBkdXJhdGlvbi90b3RhbER1cmF0aW9uIG9mIGFsbCBhbmNlc3RvciB0aW1lbGluZXMgaW1tZWRpYXRlbHkgaW4gY2FzZSwgZm9yIGV4YW1wbGUsIGluIHRoZSBtaWRkbGUgb2YgYSByZW5kZXIgbG9vcCwgb25lIHR3ZWVuIGFsdGVycyBhbm90aGVyIHR3ZWVuJ3MgdGltZVNjYWxlIHdoaWNoIHNob3ZlcyBpdHMgc3RhcnRUaW1lIGJlZm9yZSAwLCBmb3JjaW5nIHRoZSBwYXJlbnQgdGltZWxpbmUgdG8gc2hpZnQgYXJvdW5kIGFuZCBzaGlmdENoaWxkcmVuKCkgd2hpY2ggY291bGQgYWZmZWN0IHRoYXQgbmV4dCB0d2VlbidzIHJlbmRlciAoc3RhcnRUaW1lKS4gRG9lc24ndCBtYXR0ZXIgZm9yIHRoZSByb290IHRpbWVsaW5lIHRob3VnaC5cbiAgICBwYXJlbnQuX2RpcnR5ID0gMTtcbiAgICBwYXJlbnQudG90YWxEdXJhdGlvbigpO1xuICAgIHBhcmVudCA9IHBhcmVudC5wYXJlbnQ7XG4gIH1cblxuICByZXR1cm4gYW5pbWF0aW9uO1xufSxcbiAgICBfcmV3aW5kU3RhcnRBdCA9IGZ1bmN0aW9uIF9yZXdpbmRTdGFydEF0KHR3ZWVuLCB0b3RhbFRpbWUsIHN1cHByZXNzRXZlbnRzLCBmb3JjZSkge1xuICByZXR1cm4gdHdlZW4uX3N0YXJ0QXQgJiYgKF9yZXZlcnRpbmcgPyB0d2Vlbi5fc3RhcnRBdC5yZXZlcnQoX3JldmVydENvbmZpZ05vS2lsbCkgOiB0d2Vlbi52YXJzLmltbWVkaWF0ZVJlbmRlciAmJiAhdHdlZW4udmFycy5hdXRvUmV2ZXJ0IHx8IHR3ZWVuLl9zdGFydEF0LnJlbmRlcih0b3RhbFRpbWUsIHRydWUsIGZvcmNlKSk7XG59LFxuICAgIF9oYXNOb1BhdXNlZEFuY2VzdG9ycyA9IGZ1bmN0aW9uIF9oYXNOb1BhdXNlZEFuY2VzdG9ycyhhbmltYXRpb24pIHtcbiAgcmV0dXJuICFhbmltYXRpb24gfHwgYW5pbWF0aW9uLl90cyAmJiBfaGFzTm9QYXVzZWRBbmNlc3RvcnMoYW5pbWF0aW9uLnBhcmVudCk7XG59LFxuICAgIF9lbGFwc2VkQ3ljbGVEdXJhdGlvbiA9IGZ1bmN0aW9uIF9lbGFwc2VkQ3ljbGVEdXJhdGlvbihhbmltYXRpb24pIHtcbiAgcmV0dXJuIGFuaW1hdGlvbi5fcmVwZWF0ID8gX2FuaW1hdGlvbkN5Y2xlKGFuaW1hdGlvbi5fdFRpbWUsIGFuaW1hdGlvbiA9IGFuaW1hdGlvbi5kdXJhdGlvbigpICsgYW5pbWF0aW9uLl9yRGVsYXkpICogYW5pbWF0aW9uIDogMDtcbn0sXG4gICAgLy8gZmVlZCBpbiB0aGUgdG90YWxUaW1lIGFuZCBjeWNsZUR1cmF0aW9uIGFuZCBpdCdsbCByZXR1cm4gdGhlIGN5Y2xlIChpdGVyYXRpb24gbWludXMgMSkgYW5kIGlmIHRoZSBwbGF5aGVhZCBpcyBleGFjdGx5IGF0IHRoZSB2ZXJ5IEVORCwgaXQgd2lsbCBOT1QgYnVtcCB1cCB0byB0aGUgbmV4dCBjeWNsZS5cbl9hbmltYXRpb25DeWNsZSA9IGZ1bmN0aW9uIF9hbmltYXRpb25DeWNsZSh0VGltZSwgY3ljbGVEdXJhdGlvbikge1xuICB2YXIgd2hvbGUgPSBNYXRoLmZsb29yKHRUaW1lID0gX3JvdW5kUHJlY2lzZSh0VGltZSAvIGN5Y2xlRHVyYXRpb24pKTtcbiAgcmV0dXJuIHRUaW1lICYmIHdob2xlID09PSB0VGltZSA/IHdob2xlIC0gMSA6IHdob2xlO1xufSxcbiAgICBfcGFyZW50VG9DaGlsZFRvdGFsVGltZSA9IGZ1bmN0aW9uIF9wYXJlbnRUb0NoaWxkVG90YWxUaW1lKHBhcmVudFRpbWUsIGNoaWxkKSB7XG4gIHJldHVybiAocGFyZW50VGltZSAtIGNoaWxkLl9zdGFydCkgKiBjaGlsZC5fdHMgKyAoY2hpbGQuX3RzID49IDAgPyAwIDogY2hpbGQuX2RpcnR5ID8gY2hpbGQudG90YWxEdXJhdGlvbigpIDogY2hpbGQuX3REdXIpO1xufSxcbiAgICBfc2V0RW5kID0gZnVuY3Rpb24gX3NldEVuZChhbmltYXRpb24pIHtcbiAgcmV0dXJuIGFuaW1hdGlvbi5fZW5kID0gX3JvdW5kUHJlY2lzZShhbmltYXRpb24uX3N0YXJ0ICsgKGFuaW1hdGlvbi5fdER1ciAvIE1hdGguYWJzKGFuaW1hdGlvbi5fdHMgfHwgYW5pbWF0aW9uLl9ydHMgfHwgX3RpbnlOdW0pIHx8IDApKTtcbn0sXG4gICAgX2FsaWduUGxheWhlYWQgPSBmdW5jdGlvbiBfYWxpZ25QbGF5aGVhZChhbmltYXRpb24sIHRvdGFsVGltZSkge1xuICAvLyBhZGp1c3RzIHRoZSBhbmltYXRpb24ncyBfc3RhcnQgYW5kIF9lbmQgYWNjb3JkaW5nIHRvIHRoZSBwcm92aWRlZCB0b3RhbFRpbWUgKG9ubHkgaWYgdGhlIHBhcmVudCdzIHNtb290aENoaWxkVGltaW5nIGlzIHRydWUgYW5kIHRoZSBhbmltYXRpb24gaXNuJ3QgcGF1c2VkKS4gSXQgZG9lc24ndCBkbyBhbnkgcmVuZGVyaW5nIG9yIGZvcmNpbmcgdGhpbmdzIGJhY2sgaW50byBwYXJlbnQgdGltZWxpbmVzLCBldGMuIC0gdGhhdCdzIHdoYXQgdG90YWxUaW1lKCkgaXMgZm9yLlxuICB2YXIgcGFyZW50ID0gYW5pbWF0aW9uLl9kcDtcblxuICBpZiAocGFyZW50ICYmIHBhcmVudC5zbW9vdGhDaGlsZFRpbWluZyAmJiBhbmltYXRpb24uX3RzKSB7XG4gICAgYW5pbWF0aW9uLl9zdGFydCA9IF9yb3VuZFByZWNpc2UocGFyZW50Ll90aW1lIC0gKGFuaW1hdGlvbi5fdHMgPiAwID8gdG90YWxUaW1lIC8gYW5pbWF0aW9uLl90cyA6ICgoYW5pbWF0aW9uLl9kaXJ0eSA/IGFuaW1hdGlvbi50b3RhbER1cmF0aW9uKCkgOiBhbmltYXRpb24uX3REdXIpIC0gdG90YWxUaW1lKSAvIC1hbmltYXRpb24uX3RzKSk7XG5cbiAgICBfc2V0RW5kKGFuaW1hdGlvbik7XG5cbiAgICBwYXJlbnQuX2RpcnR5IHx8IF91bmNhY2hlKHBhcmVudCwgYW5pbWF0aW9uKTsgLy9mb3IgcGVyZm9ybWFuY2UgaW1wcm92ZW1lbnQuIElmIHRoZSBwYXJlbnQncyBjYWNoZSBpcyBhbHJlYWR5IGRpcnR5LCBpdCBhbHJlYWR5IHRvb2sgY2FyZSBvZiBtYXJraW5nIHRoZSBhbmNlc3RvcnMgYXMgZGlydHkgdG9vLCBzbyBza2lwIHRoZSBmdW5jdGlvbiBjYWxsIGhlcmUuXG4gIH1cblxuICByZXR1cm4gYW5pbWF0aW9uO1xufSxcblxuLypcbl90b3RhbFRpbWVUb1RpbWUgPSAoY2xhbXBlZFRvdGFsVGltZSwgZHVyYXRpb24sIHJlcGVhdCwgcmVwZWF0RGVsYXksIHlveW8pID0+IHtcblx0bGV0IGN5Y2xlRHVyYXRpb24gPSBkdXJhdGlvbiArIHJlcGVhdERlbGF5LFxuXHRcdHRpbWUgPSBfcm91bmQoY2xhbXBlZFRvdGFsVGltZSAlIGN5Y2xlRHVyYXRpb24pO1xuXHRpZiAodGltZSA+IGR1cmF0aW9uKSB7XG5cdFx0dGltZSA9IGR1cmF0aW9uO1xuXHR9XG5cdHJldHVybiAoeW95byAmJiAofn4oY2xhbXBlZFRvdGFsVGltZSAvIGN5Y2xlRHVyYXRpb24pICYgMSkpID8gZHVyYXRpb24gLSB0aW1lIDogdGltZTtcbn0sXG4qL1xuX3Bvc3RBZGRDaGVja3MgPSBmdW5jdGlvbiBfcG9zdEFkZENoZWNrcyh0aW1lbGluZSwgY2hpbGQpIHtcbiAgdmFyIHQ7XG5cbiAgaWYgKGNoaWxkLl90aW1lIHx8ICFjaGlsZC5fZHVyICYmIGNoaWxkLl9pbml0dGVkIHx8IGNoaWxkLl9zdGFydCA8IHRpbWVsaW5lLl90aW1lICYmIChjaGlsZC5fZHVyIHx8ICFjaGlsZC5hZGQpKSB7XG4gICAgLy8gaW4gY2FzZSwgZm9yIGV4YW1wbGUsIHRoZSBfc3RhcnQgaXMgbW92ZWQgb24gYSB0d2VlbiB0aGF0IGhhcyBhbHJlYWR5IHJlbmRlcmVkLCBvciBpZiBpdCdzIGJlaW5nIGluc2VydGVkIGludG8gYSB0aW1lbGluZSBCRUZPUkUgd2hlcmUgdGhlIHBsYXloZWFkIGlzIGN1cnJlbnRseS4gSW1hZ2luZSBpdCdzIGF0IGl0cyBlbmQgc3RhdGUsIHRoZW4gdGhlIHN0YXJ0VGltZSBpcyBtb3ZlZCBXQVkgbGF0ZXIgKGFmdGVyIHRoZSBlbmQgb2YgdGhpcyB0aW1lbGluZSksIGl0IHNob3VsZCByZW5kZXIgYXQgaXRzIGJlZ2lubmluZy4gU3BlY2lhbCBjYXNlOiBpZiBpdCdzIGEgdGltZWxpbmUgKGhhcyAuYWRkKCkgbWV0aG9kKSBhbmQgbm8gZHVyYXRpb24sIHdlIGNhbiBza2lwIHJlbmRlcmluZyBiZWNhdXNlIHRoZSB1c2VyIG1heSBiZSBwb3B1bGF0aW5nIGl0IEFGVEVSIGFkZGluZyBpdCB0byBhIHBhcmVudCB0aW1lbGluZSAodW5jb252ZW50aW9uYWwsIGJ1dCBwb3NzaWJsZSwgYW5kIHdlIHdvdWxkbid0IHdhbnQgaXQgdG8gZ2V0IHJlbW92ZWQgaWYgdGhlIHBhcmVudCdzIGF1dG9SZW1vdmVDaGlsZHJlbiBpcyB0cnVlKS5cbiAgICB0ID0gX3BhcmVudFRvQ2hpbGRUb3RhbFRpbWUodGltZWxpbmUucmF3VGltZSgpLCBjaGlsZCk7XG5cbiAgICBpZiAoIWNoaWxkLl9kdXIgfHwgX2NsYW1wKDAsIGNoaWxkLnRvdGFsRHVyYXRpb24oKSwgdCkgLSBjaGlsZC5fdFRpbWUgPiBfdGlueU51bSkge1xuICAgICAgY2hpbGQucmVuZGVyKHQsIHRydWUpO1xuICAgIH1cbiAgfSAvL2lmIHRoZSB0aW1lbGluZSBoYXMgYWxyZWFkeSBlbmRlZCBidXQgdGhlIGluc2VydGVkIHR3ZWVuL3RpbWVsaW5lIGV4dGVuZHMgdGhlIGR1cmF0aW9uLCB3ZSBzaG91bGQgZW5hYmxlIHRoaXMgdGltZWxpbmUgYWdhaW4gc28gdGhhdCBpdCByZW5kZXJzIHByb3Blcmx5LiBXZSBzaG91bGQgYWxzbyBhbGlnbiB0aGUgcGxheWhlYWQgd2l0aCB0aGUgcGFyZW50IHRpbWVsaW5lJ3Mgd2hlbiBhcHByb3ByaWF0ZS5cblxuXG4gIGlmIChfdW5jYWNoZSh0aW1lbGluZSwgY2hpbGQpLl9kcCAmJiB0aW1lbGluZS5faW5pdHRlZCAmJiB0aW1lbGluZS5fdGltZSA+PSB0aW1lbGluZS5fZHVyICYmIHRpbWVsaW5lLl90cykge1xuICAgIC8vaW4gY2FzZSBhbnkgb2YgdGhlIGFuY2VzdG9ycyBoYWQgY29tcGxldGVkIGJ1dCBzaG91bGQgbm93IGJlIGVuYWJsZWQuLi5cbiAgICBpZiAodGltZWxpbmUuX2R1ciA8IHRpbWVsaW5lLmR1cmF0aW9uKCkpIHtcbiAgICAgIHQgPSB0aW1lbGluZTtcblxuICAgICAgd2hpbGUgKHQuX2RwKSB7XG4gICAgICAgIHQucmF3VGltZSgpID49IDAgJiYgdC50b3RhbFRpbWUodC5fdFRpbWUpOyAvL21vdmVzIHRoZSB0aW1lbGluZSAoc2hpZnRzIGl0cyBzdGFydFRpbWUpIGlmIG5lY2Vzc2FyeSwgYW5kIGFsc28gZW5hYmxlcyBpdC4gSWYgaXQncyBjdXJyZW50bHkgemVybywgdGhvdWdoLCBpdCBtYXkgbm90IGJlIHNjaGVkdWxlZCB0byByZW5kZXIgdW50aWwgbGF0ZXIgc28gdGhlcmUncyBubyBuZWVkIHRvIGZvcmNlIGl0IHRvIGFsaWduIHdpdGggdGhlIGN1cnJlbnQgcGxheWhlYWQgcG9zaXRpb24uIE9ubHkgbW92ZSB0byBjYXRjaCB1cCB3aXRoIHRoZSBwbGF5aGVhZC5cblxuICAgICAgICB0ID0gdC5fZHA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGltZWxpbmUuX3pUaW1lID0gLV90aW55TnVtOyAvLyBoZWxwcyBlbnN1cmUgdGhhdCB0aGUgbmV4dCByZW5kZXIoKSB3aWxsIGJlIGZvcmNlZCAoY3Jvc3NpbmdTdGFydCA9IHRydWUgaW4gcmVuZGVyKCkpLCBldmVuIGlmIHRoZSBkdXJhdGlvbiBoYXNuJ3QgY2hhbmdlZCAod2UncmUgYWRkaW5nIGEgY2hpbGQgd2hpY2ggd291bGQgbmVlZCB0byBnZXQgcmVuZGVyZWQpLiBEZWZpbml0ZWx5IGFuIGVkZ2UgY2FzZS4gTm90ZTogd2UgTVVTVCBkbyB0aGlzIEFGVEVSIHRoZSBsb29wIGFib3ZlIHdoZXJlIHRoZSB0b3RhbFRpbWUoKSBtaWdodCB0cmlnZ2VyIGEgcmVuZGVyKCkgYmVjYXVzZSB0aGlzIF9hZGRUb1RpbWVsaW5lKCkgbWV0aG9kIGdldHMgY2FsbGVkIGZyb20gdGhlIEFuaW1hdGlvbiBjb25zdHJ1Y3RvciwgQkVGT1JFIHR3ZWVucyBldmVuIHJlY29yZCB0aGVpciB0YXJnZXRzLCBldGMuIHNvIHdlIHdvdWxkbid0IHdhbnQgdGhpbmdzIHRvIGdldCB0cmlnZ2VyZWQgaW4gdGhlIHdyb25nIG9yZGVyLlxuICB9XG59LFxuICAgIF9hZGRUb1RpbWVsaW5lID0gZnVuY3Rpb24gX2FkZFRvVGltZWxpbmUodGltZWxpbmUsIGNoaWxkLCBwb3NpdGlvbiwgc2tpcENoZWNrcykge1xuICBjaGlsZC5wYXJlbnQgJiYgX3JlbW92ZUZyb21QYXJlbnQoY2hpbGQpO1xuICBjaGlsZC5fc3RhcnQgPSBfcm91bmRQcmVjaXNlKChfaXNOdW1iZXIocG9zaXRpb24pID8gcG9zaXRpb24gOiAhcG9zaXRpb24gJiYgX2lzRnJvbU9yRnJvbVN0YXJ0KGNoaWxkKSAmJiAoIXRpbWVsaW5lLl9sYXN0IHx8IHRpbWVsaW5lLl9sYXN0Ll9zdGFydCA+PSB0aW1lbGluZS5fdGltZSkgPyB0aW1lbGluZS5fbGFzdCA/IHRpbWVsaW5lLl9sYXN0Ll9zdGFydCA6IHRpbWVsaW5lLl90aW1lIDogcG9zaXRpb24gfHwgdGltZWxpbmUgIT09IF9nbG9iYWxUaW1lbGluZSA/IF9wYXJzZVBvc2l0aW9uKHRpbWVsaW5lLCBwb3NpdGlvbiwgY2hpbGQpIDogdGltZWxpbmUuX3RpbWUpICsgY2hpbGQuX2RlbGF5KTsgLy8gYSBmcm9tKCkvc3RhcnRBdCB0d2VlbidzIGludGVybmFsIF9zdGFydEF0IGdldHMgYWRkZWQgYW5kIHRoZW4gaW1tZWRpYXRlbHkgcmVtb3ZlZCwgc28gc2tpcCBfcGFyc2VQb3NpdGlvbigpIHdoaWNoIGNhbGxzIGR1cmF0aW9uKCkgKGEgZnVsbCB3YWxrIG9mIGEgZGlydHkgdGltZWxpbmUsIG1ha2luZyBsYXJnZSBmcm9tKCkgdGltZWxpbmVzIE8oblx1MDBCMikpLiBEcm9wcGluZyBpdCBhdCB0aGUgX2xhc3QgY2hpbGQncyBfc3RhcnQga2VlcHMgdGhlIHNvcnRlZCBpbnNlcnQgTygxKSwgYW5kIHRoZSBwbGF5aGVhZCBjaGVjayBhdm9pZHMgYSByZW5kZXIgaW4gX3Bvc3RBZGRDaGVja3MoKS5cblxuICBjaGlsZC5fZW5kID0gX3JvdW5kUHJlY2lzZShjaGlsZC5fc3RhcnQgKyAoY2hpbGQudG90YWxEdXJhdGlvbigpIC8gTWF0aC5hYnMoY2hpbGQudGltZVNjYWxlKCkpIHx8IDApKTtcblxuICBfYWRkTGlua2VkTGlzdEl0ZW0odGltZWxpbmUsIGNoaWxkLCBcIl9maXJzdFwiLCBcIl9sYXN0XCIsIHRpbWVsaW5lLl9zb3J0ID8gXCJfc3RhcnRcIiA6IDApO1xuXG4gIF9pc0Zyb21PckZyb21TdGFydChjaGlsZCkgfHwgKHRpbWVsaW5lLl9yZWNlbnQgPSBjaGlsZCk7XG4gIHNraXBDaGVja3MgfHwgX3Bvc3RBZGRDaGVja3ModGltZWxpbmUsIGNoaWxkKTtcbiAgdGltZWxpbmUuX3RzIDwgMCAmJiBfYWxpZ25QbGF5aGVhZCh0aW1lbGluZSwgdGltZWxpbmUuX3RUaW1lKTsgLy8gaWYgdGhlIHRpbWVsaW5lIGlzIHJldmVyc2VkIGFuZCB0aGUgbmV3IGNoaWxkIG1ha2VzIGl0IGxvbmdlciwgd2UgbWF5IG5lZWQgdG8gYWRqdXN0IHRoZSBwYXJlbnQncyBfc3RhcnQgKHB1c2ggaXQgYmFjaylcblxuICByZXR1cm4gdGltZWxpbmU7XG59LFxuICAgIF9zY3JvbGxUcmlnZ2VyID0gZnVuY3Rpb24gX3Njcm9sbFRyaWdnZXIoYW5pbWF0aW9uLCB0cmlnZ2VyKSB7XG4gIHJldHVybiAoX2dsb2JhbHMuU2Nyb2xsVHJpZ2dlciB8fCBfbWlzc2luZ1BsdWdpbihcInNjcm9sbFRyaWdnZXJcIiwgdHJpZ2dlcikpICYmIF9nbG9iYWxzLlNjcm9sbFRyaWdnZXIuY3JlYXRlKHRyaWdnZXIsIGFuaW1hdGlvbik7XG59LFxuICAgIF9hdHRlbXB0SW5pdFR3ZWVuID0gZnVuY3Rpb24gX2F0dGVtcHRJbml0VHdlZW4odHdlZW4sIHRpbWUsIGZvcmNlLCBzdXBwcmVzc0V2ZW50cywgdFRpbWUpIHtcbiAgX2luaXRUd2Vlbih0d2VlbiwgdGltZSwgdFRpbWUpO1xuXG4gIGlmICghdHdlZW4uX2luaXR0ZWQpIHtcbiAgICByZXR1cm4gMTtcbiAgfVxuXG4gIGlmICghZm9yY2UgJiYgdHdlZW4uX3B0ICYmICFfcmV2ZXJ0aW5nICYmICh0d2Vlbi5fZHVyICYmIHR3ZWVuLnZhcnMubGF6eSAhPT0gZmFsc2UgfHwgIXR3ZWVuLl9kdXIgJiYgdHdlZW4udmFycy5sYXp5KSAmJiBfbGFzdFJlbmRlcmVkRnJhbWUgIT09IF90aWNrZXIuZnJhbWUpIHtcbiAgICBfbGF6eVR3ZWVucy5wdXNoKHR3ZWVuKTtcblxuICAgIHR3ZWVuLl9sYXp5ID0gW3RUaW1lLCBzdXBwcmVzc0V2ZW50c107XG4gICAgcmV0dXJuIDE7XG4gIH1cbn0sXG4gICAgX3BhcmVudFBsYXloZWFkSXNCZWZvcmVTdGFydCA9IGZ1bmN0aW9uIF9wYXJlbnRQbGF5aGVhZElzQmVmb3JlU3RhcnQoX3JlZikge1xuICB2YXIgcGFyZW50ID0gX3JlZi5wYXJlbnQ7XG4gIHJldHVybiBwYXJlbnQgJiYgcGFyZW50Ll90cyAmJiBwYXJlbnQuX2luaXR0ZWQgJiYgIXBhcmVudC5fbG9jayAmJiAocGFyZW50LnJhd1RpbWUoKSA8IDAgfHwgX3BhcmVudFBsYXloZWFkSXNCZWZvcmVTdGFydChwYXJlbnQpKTtcbn0sXG4gICAgLy8gY2hlY2sgcGFyZW50J3MgX2xvY2sgYmVjYXVzZSB3aGVuIGEgdGltZWxpbmUgcmVwZWF0cy95b3lvcyBhbmQgZG9lcyBpdHMgYXJ0aWZpY2lhbCB3cmFwcGluZywgd2Ugc2hvdWxkbid0IGZvcmNlIHRoZSByYXRpbyBiYWNrIHRvIDBcbl9pc0Zyb21PckZyb21TdGFydCA9IGZ1bmN0aW9uIF9pc0Zyb21PckZyb21TdGFydChfcmVmMikge1xuICB2YXIgZGF0YSA9IF9yZWYyLmRhdGE7XG4gIHJldHVybiBkYXRhID09PSBcImlzRnJvbVN0YXJ0XCIgfHwgZGF0YSA9PT0gXCJpc1N0YXJ0XCI7XG59LFxuICAgIF9yZW5kZXJaZXJvRHVyYXRpb25Ud2VlbiA9IGZ1bmN0aW9uIF9yZW5kZXJaZXJvRHVyYXRpb25Ud2Vlbih0d2VlbiwgdG90YWxUaW1lLCBzdXBwcmVzc0V2ZW50cywgZm9yY2UpIHtcbiAgdmFyIHByZXZSYXRpbyA9IHR3ZWVuLnJhdGlvLFxuICAgICAgcmF0aW8gPSB0b3RhbFRpbWUgPCAwIHx8ICF0b3RhbFRpbWUgJiYgKCF0d2Vlbi5fc3RhcnQgJiYgX3BhcmVudFBsYXloZWFkSXNCZWZvcmVTdGFydCh0d2VlbikgJiYgISghdHdlZW4uX2luaXR0ZWQgJiYgX2lzRnJvbU9yRnJvbVN0YXJ0KHR3ZWVuKSkgfHwgKHR3ZWVuLl90cyA8IDAgfHwgdHdlZW4uX2RwLl90cyA8IDApICYmICFfaXNGcm9tT3JGcm9tU3RhcnQodHdlZW4pKSA/IDAgOiAxLFxuICAgICAgLy8gaWYgdGhlIHR3ZWVuIG9yIGl0cyBwYXJlbnQgaXMgcmV2ZXJzZWQgYW5kIHRoZSB0b3RhbFRpbWUgaXMgMCwgd2Ugc2hvdWxkIGdvIHRvIGEgcmF0aW8gb2YgMC4gRWRnZSBjYXNlOiBpZiBhIGZyb20oKSBvciBmcm9tVG8oKSBzdGFnZ2VyIHR3ZWVuIGlzIHBsYWNlZCBsYXRlciBpbiBhIHRpbWVsaW5lLCB0aGUgXCJzdGFydEF0XCIgemVyby1kdXJhdGlvbiB0d2VlbiBjb3VsZCBpbml0aWFsbHkgcmVuZGVyIGF0IGEgdGltZSB3aGVuIHRoZSBwYXJlbnQgdGltZWxpbmUncyBwbGF5aGVhZCBpcyB0ZWNobmljYWxseSBCRUZPUkUgd2hlcmUgdGhpcyB0d2VlbiBpcywgc28gbWFrZSBzdXJlIHRoYXQgYW55IFwiZnJvbVwiIGFuZCBcImZyb21Ub1wiIHN0YXJ0QXQgdHdlZW5zIGFyZSByZW5kZXJlZCB0aGUgZmlyc3QgdGltZSBhdCBhIHJhdGlvIG9mIDEuXG4gIHJlcGVhdERlbGF5ID0gdHdlZW4uX3JEZWxheSxcbiAgICAgIHRUaW1lID0gMCxcbiAgICAgIHB0LFxuICAgICAgaXRlcmF0aW9uLFxuICAgICAgcHJldkl0ZXJhdGlvbjtcblxuICBpZiAocmVwZWF0RGVsYXkgJiYgdHdlZW4uX3JlcGVhdCkge1xuICAgIC8vIGluIGNhc2UgdGhlcmUncyBhIHplcm8tZHVyYXRpb24gdHdlZW4gdGhhdCBoYXMgYSByZXBlYXQgd2l0aCBhIHJlcGVhdERlbGF5XG4gICAgdFRpbWUgPSBfY2xhbXAoMCwgdHdlZW4uX3REdXIsIHRvdGFsVGltZSk7XG4gICAgaXRlcmF0aW9uID0gX2FuaW1hdGlvbkN5Y2xlKHRUaW1lLCByZXBlYXREZWxheSk7XG4gICAgdHdlZW4uX3lveW8gJiYgaXRlcmF0aW9uICYgMSAmJiAocmF0aW8gPSAxIC0gcmF0aW8pO1xuXG4gICAgaWYgKGl0ZXJhdGlvbiAhPT0gX2FuaW1hdGlvbkN5Y2xlKHR3ZWVuLl90VGltZSwgcmVwZWF0RGVsYXkpKSB7XG4gICAgICAvLyBpZiBpdGVyYXRpb24gY2hhbmdlZFxuICAgICAgcHJldlJhdGlvID0gMSAtIHJhdGlvO1xuICAgICAgdHdlZW4udmFycy5yZXBlYXRSZWZyZXNoICYmIHR3ZWVuLl9pbml0dGVkICYmIHR3ZWVuLmludmFsaWRhdGUoKTtcbiAgICB9XG4gIH1cblxuICBpZiAocmF0aW8gIT09IHByZXZSYXRpbyB8fCBfcmV2ZXJ0aW5nIHx8IGZvcmNlIHx8IHR3ZWVuLl96VGltZSA9PT0gX3RpbnlOdW0gfHwgIXRvdGFsVGltZSAmJiB0d2Vlbi5felRpbWUpIHtcbiAgICBpZiAoIXR3ZWVuLl9pbml0dGVkICYmIF9hdHRlbXB0SW5pdFR3ZWVuKHR3ZWVuLCB0b3RhbFRpbWUsIGZvcmNlLCBzdXBwcmVzc0V2ZW50cywgdFRpbWUpKSB7XG4gICAgICAvLyBpZiB3ZSByZW5kZXIgdGhlIHZlcnkgYmVnaW5uaW5nICh0aW1lID09IDApIG9mIGEgZnJvbVRvKCksIHdlIG11c3QgZm9yY2UgdGhlIHJlbmRlciAobm9ybWFsIHR3ZWVucyB3b3VsZG4ndCBuZWVkIHRvIHJlbmRlciBhdCBhIHRpbWUgb2YgMCB3aGVuIHRoZSBwcmV2VGltZSB3YXMgYWxzbyAwKS4gVGhpcyBpcyBhbHNvIG1hbmRhdG9yeSB0byBtYWtlIHN1cmUgb3ZlcndyaXRpbmcga2lja3MgaW4gaW1tZWRpYXRlbHkuXG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgcHJldkl0ZXJhdGlvbiA9IHR3ZWVuLl96VGltZTtcbiAgICB0d2Vlbi5felRpbWUgPSB0b3RhbFRpbWUgfHwgKHN1cHByZXNzRXZlbnRzID8gX3RpbnlOdW0gOiAwKTsgLy8gd2hlbiB0aGUgcGxheWhlYWQgYXJyaXZlcyBhdCBFWEFDVExZIHRpbWUgMCAocmlnaHQgb24gdG9wKSBvZiBhIHplcm8tZHVyYXRpb24gdHdlZW4sIHdlIG5lZWQgdG8gZGlzY2VybiBpZiBldmVudHMgYXJlIHN1cHByZXNzZWQgc28gdGhhdCB3aGVuIHRoZSBwbGF5aGVhZCBtb3ZlcyBhZ2FpbiAobmV4dCB0aW1lKSwgaXQnbGwgdHJpZ2dlciB0aGUgY2FsbGJhY2suIElmIGV2ZW50cyBhcmUgTk9UIHN1cHByZXNzZWQsIG9idmlvdXNseSB0aGUgY2FsbGJhY2sgd291bGQgYmUgdHJpZ2dlcmVkIGluIHRoaXMgcmVuZGVyLiBCYXNpY2FsbHksIHRoZSBjYWxsYmFjayBzaG91bGQgZmlyZSBlaXRoZXIgd2hlbiB0aGUgcGxheWhlYWQgQVJSSVZFUyBvciBMRUFWRVMgdGhpcyBleGFjdCBzcG90LCBub3QgYm90aC4gSW1hZ2luZSBkb2luZyBhIHRpbWVsaW5lLnNlZWsoMCkgYW5kIHRoZXJlJ3MgYSBjYWxsYmFjayB0aGF0IHNpdHMgYXQgMC4gU2luY2UgZXZlbnRzIGFyZSBzdXBwcmVzc2VkIG9uIHRoYXQgc2VlaygpIGJ5IGRlZmF1bHQsIG5vdGhpbmcgd2lsbCBmaXJlLCBidXQgd2hlbiB0aGUgcGxheWhlYWQgbW92ZXMgb2ZmIG9mIHRoYXQgcG9zaXRpb24sIHRoZSBjYWxsYmFjayBzaG91bGQgZmlyZS4gVGhpcyBiZWhhdmlvciBpcyB3aGF0IHBlb3BsZSBpbnR1aXRpdmVseSBleHBlY3QuXG5cbiAgICBzdXBwcmVzc0V2ZW50cyB8fCAoc3VwcHJlc3NFdmVudHMgPSB0b3RhbFRpbWUgJiYgIXByZXZJdGVyYXRpb24pOyAvLyBpZiBpdCB3YXMgcmVuZGVyZWQgcHJldmlvdXNseSBhdCBleGFjdGx5IDAgKF96VGltZSkgYW5kIG5vdyB0aGUgcGxheWhlYWQgaXMgbW92aW5nIGF3YXksIERPTidUIGZpcmUgY2FsbGJhY2tzIG90aGVyd2lzZSB0aGV5J2xsIHNlZW0gbGlrZSBkdXBsaWNhdGVzLlxuXG4gICAgdHdlZW4ucmF0aW8gPSByYXRpbztcbiAgICB0d2Vlbi5fZnJvbSAmJiAocmF0aW8gPSAxIC0gcmF0aW8pO1xuICAgIHR3ZWVuLl90aW1lID0gMDtcbiAgICB0d2Vlbi5fdFRpbWUgPSB0VGltZTtcbiAgICBwdCA9IHR3ZWVuLl9wdDtcblxuICAgIHdoaWxlIChwdCkge1xuICAgICAgcHQucihyYXRpbywgcHQuZCk7XG4gICAgICBwdCA9IHB0Ll9uZXh0O1xuICAgIH1cblxuICAgIHRvdGFsVGltZSA8IDAgJiYgX3Jld2luZFN0YXJ0QXQodHdlZW4sIHRvdGFsVGltZSwgc3VwcHJlc3NFdmVudHMsIHRydWUpO1xuICAgIHR3ZWVuLl9vblVwZGF0ZSAmJiAhc3VwcHJlc3NFdmVudHMgJiYgX2NhbGxiYWNrKHR3ZWVuLCBcIm9uVXBkYXRlXCIpO1xuICAgIHRUaW1lICYmIHR3ZWVuLl9yZXBlYXQgJiYgIXN1cHByZXNzRXZlbnRzICYmIHR3ZWVuLnBhcmVudCAmJiBfY2FsbGJhY2sodHdlZW4sIFwib25SZXBlYXRcIik7XG5cbiAgICBpZiAoKHRvdGFsVGltZSA+PSB0d2Vlbi5fdER1ciB8fCB0b3RhbFRpbWUgPCAwKSAmJiB0d2Vlbi5yYXRpbyA9PT0gcmF0aW8pIHtcbiAgICAgIHJhdGlvICYmIF9yZW1vdmVGcm9tUGFyZW50KHR3ZWVuLCAxKTtcblxuICAgICAgaWYgKCFzdXBwcmVzc0V2ZW50cyAmJiAhX3JldmVydGluZykge1xuICAgICAgICBfY2FsbGJhY2sodHdlZW4sIHJhdGlvID8gXCJvbkNvbXBsZXRlXCIgOiBcIm9uUmV2ZXJzZUNvbXBsZXRlXCIsIHRydWUpO1xuXG4gICAgICAgIHR3ZWVuLl9wcm9tICYmIHR3ZWVuLl9wcm9tKCk7XG4gICAgICB9XG4gICAgfVxuICB9IGVsc2UgaWYgKCF0d2Vlbi5felRpbWUpIHtcbiAgICB0d2Vlbi5felRpbWUgPSB0b3RhbFRpbWU7XG4gIH1cbn0sXG4gICAgX2ZpbmROZXh0UGF1c2VUd2VlbiA9IGZ1bmN0aW9uIF9maW5kTmV4dFBhdXNlVHdlZW4oYW5pbWF0aW9uLCBwcmV2VGltZSwgdGltZSkge1xuICB2YXIgY2hpbGQ7XG5cbiAgaWYgKHRpbWUgPiBwcmV2VGltZSkge1xuICAgIGNoaWxkID0gYW5pbWF0aW9uLl9maXJzdDtcblxuICAgIHdoaWxlIChjaGlsZCAmJiBjaGlsZC5fc3RhcnQgPD0gdGltZSkge1xuICAgICAgaWYgKGNoaWxkLmRhdGEgPT09IFwiaXNQYXVzZVwiICYmIGNoaWxkLl9zdGFydCA+IHByZXZUaW1lKSB7XG4gICAgICAgIHJldHVybiBjaGlsZDtcbiAgICAgIH1cblxuICAgICAgY2hpbGQgPSBjaGlsZC5fbmV4dDtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgY2hpbGQgPSBhbmltYXRpb24uX2xhc3Q7XG5cbiAgICB3aGlsZSAoY2hpbGQgJiYgY2hpbGQuX3N0YXJ0ID49IHRpbWUpIHtcbiAgICAgIGlmIChjaGlsZC5kYXRhID09PSBcImlzUGF1c2VcIiAmJiBjaGlsZC5fc3RhcnQgPCBwcmV2VGltZSkge1xuICAgICAgICByZXR1cm4gY2hpbGQ7XG4gICAgICB9XG5cbiAgICAgIGNoaWxkID0gY2hpbGQuX3ByZXY7XG4gICAgfVxuICB9XG59LFxuICAgIF9zZXREdXJhdGlvbiA9IGZ1bmN0aW9uIF9zZXREdXJhdGlvbihhbmltYXRpb24sIGR1cmF0aW9uLCBza2lwVW5jYWNoZSwgbGVhdmVQbGF5aGVhZCkge1xuICB2YXIgcmVwZWF0ID0gYW5pbWF0aW9uLl9yZXBlYXQsXG4gICAgICBkdXIgPSBfcm91bmRQcmVjaXNlKGR1cmF0aW9uKSB8fCAwLFxuICAgICAgdG90YWxQcm9ncmVzcyA9IGFuaW1hdGlvbi5fdFRpbWUgLyBhbmltYXRpb24uX3REdXI7XG4gIHRvdGFsUHJvZ3Jlc3MgJiYgIWxlYXZlUGxheWhlYWQgJiYgKGFuaW1hdGlvbi5fdGltZSAqPSBkdXIgLyBhbmltYXRpb24uX2R1cik7XG4gIGFuaW1hdGlvbi5fZHVyID0gZHVyO1xuICBhbmltYXRpb24uX3REdXIgPSAhcmVwZWF0ID8gZHVyIDogcmVwZWF0IDwgMCA/IDFlMTAgOiBfcm91bmRQcmVjaXNlKGR1ciAqIChyZXBlYXQgKyAxKSArIGFuaW1hdGlvbi5fckRlbGF5ICogcmVwZWF0KTtcbiAgdG90YWxQcm9ncmVzcyA+IDAgJiYgIWxlYXZlUGxheWhlYWQgJiYgX2FsaWduUGxheWhlYWQoYW5pbWF0aW9uLCBhbmltYXRpb24uX3RUaW1lID0gYW5pbWF0aW9uLl90RHVyICogdG90YWxQcm9ncmVzcyk7XG4gIGFuaW1hdGlvbi5wYXJlbnQgJiYgX3NldEVuZChhbmltYXRpb24pO1xuICBza2lwVW5jYWNoZSB8fCBfdW5jYWNoZShhbmltYXRpb24ucGFyZW50LCBhbmltYXRpb24pO1xuICByZXR1cm4gYW5pbWF0aW9uO1xufSxcbiAgICBfb25VcGRhdGVUb3RhbER1cmF0aW9uID0gZnVuY3Rpb24gX29uVXBkYXRlVG90YWxEdXJhdGlvbihhbmltYXRpb24pIHtcbiAgcmV0dXJuIGFuaW1hdGlvbiBpbnN0YW5jZW9mIFRpbWVsaW5lID8gX3VuY2FjaGUoYW5pbWF0aW9uKSA6IF9zZXREdXJhdGlvbihhbmltYXRpb24sIGFuaW1hdGlvbi5fZHVyKTtcbn0sXG4gICAgX3plcm9Qb3NpdGlvbiA9IHtcbiAgX3N0YXJ0OiAwLFxuICBlbmRUaW1lOiBfZW1wdHlGdW5jLFxuICB0b3RhbER1cmF0aW9uOiBfZW1wdHlGdW5jXG59LFxuICAgIF9wYXJzZVBvc2l0aW9uID0gZnVuY3Rpb24gX3BhcnNlUG9zaXRpb24oYW5pbWF0aW9uLCBwb3NpdGlvbiwgcGVyY2VudEFuaW1hdGlvbikge1xuICB2YXIgbGFiZWxzID0gYW5pbWF0aW9uLmxhYmVscyxcbiAgICAgIHJlY2VudCA9IGFuaW1hdGlvbi5fcmVjZW50IHx8IF96ZXJvUG9zaXRpb24sXG4gICAgICBjbGlwcGVkRHVyYXRpb24gPSBhbmltYXRpb24uZHVyYXRpb24oKSA+PSBfYmlnTnVtID8gcmVjZW50LmVuZFRpbWUoZmFsc2UpIDogYW5pbWF0aW9uLl9kdXIsXG4gICAgICAvL2luIGNhc2UgdGhlcmUncyBhIGNoaWxkIHRoYXQgaW5maW5pdGVseSByZXBlYXRzLCB1c2VycyBhbG1vc3QgbmV2ZXIgaW50ZW5kIGZvciB0aGUgaW5zZXJ0aW9uIHBvaW50IG9mIGEgbmV3IGNoaWxkIHRvIGJlIGJhc2VkIG9uIGEgU1VQRVIgbG9uZyB2YWx1ZSBsaWtlIHRoYXQgc28gd2UgY2xpcCBpdCBhbmQgYXNzdW1lIHRoZSBtb3N0IHJlY2VudGx5LWFkZGVkIGNoaWxkJ3MgZW5kVGltZSBzaG91bGQgYmUgdXNlZCBpbnN0ZWFkLlxuICBpLFxuICAgICAgb2Zmc2V0LFxuICAgICAgaXNQZXJjZW50O1xuXG4gIGlmIChfaXNTdHJpbmcocG9zaXRpb24pICYmIChpc05hTihwb3NpdGlvbikgfHwgcG9zaXRpb24gaW4gbGFiZWxzKSkge1xuICAgIC8vaWYgdGhlIHN0cmluZyBpcyBhIG51bWJlciBsaWtlIFwiMVwiLCBjaGVjayB0byBzZWUgaWYgdGhlcmUncyBhIGxhYmVsIHdpdGggdGhhdCBuYW1lLCBvdGhlcndpc2UgaW50ZXJwcmV0IGl0IGFzIGEgbnVtYmVyIChhYnNvbHV0ZSB2YWx1ZSkuXG4gICAgb2Zmc2V0ID0gcG9zaXRpb24uY2hhckF0KDApO1xuICAgIGlzUGVyY2VudCA9IHBvc2l0aW9uLnN1YnN0cigtMSkgPT09IFwiJVwiO1xuICAgIGkgPSBwb3NpdGlvbi5pbmRleE9mKFwiPVwiKTtcblxuICAgIGlmIChvZmZzZXQgPT09IFwiPFwiIHx8IG9mZnNldCA9PT0gXCI+XCIpIHtcbiAgICAgIGkgPj0gMCAmJiAocG9zaXRpb24gPSBwb3NpdGlvbi5yZXBsYWNlKC89LywgXCJcIikpO1xuICAgICAgcmV0dXJuIChvZmZzZXQgPT09IFwiPFwiID8gcmVjZW50Ll9zdGFydCA6IHJlY2VudC5lbmRUaW1lKHJlY2VudC5fcmVwZWF0ID49IDApKSArIChwYXJzZUZsb2F0KHBvc2l0aW9uLnN1YnN0cigxKSkgfHwgMCkgKiAoaXNQZXJjZW50ID8gKGkgPCAwID8gcmVjZW50IDogcGVyY2VudEFuaW1hdGlvbikudG90YWxEdXJhdGlvbigpIC8gMTAwIDogMSk7XG4gICAgfVxuXG4gICAgaWYgKGkgPCAwKSB7XG4gICAgICBwb3NpdGlvbiBpbiBsYWJlbHMgfHwgKGxhYmVsc1twb3NpdGlvbl0gPSBjbGlwcGVkRHVyYXRpb24pO1xuICAgICAgcmV0dXJuIGxhYmVsc1twb3NpdGlvbl07XG4gICAgfVxuXG4gICAgb2Zmc2V0ID0gcGFyc2VGbG9hdChwb3NpdGlvbi5jaGFyQXQoaSAtIDEpICsgcG9zaXRpb24uc3Vic3RyKGkgKyAxKSk7XG5cbiAgICBpZiAoaXNQZXJjZW50ICYmIHBlcmNlbnRBbmltYXRpb24pIHtcbiAgICAgIG9mZnNldCA9IG9mZnNldCAvIDEwMCAqIChfaXNBcnJheShwZXJjZW50QW5pbWF0aW9uKSA/IHBlcmNlbnRBbmltYXRpb25bMF0gOiBwZXJjZW50QW5pbWF0aW9uKS50b3RhbER1cmF0aW9uKCk7XG4gICAgfVxuXG4gICAgcmV0dXJuIGkgPiAxID8gX3BhcnNlUG9zaXRpb24oYW5pbWF0aW9uLCBwb3NpdGlvbi5zdWJzdHIoMCwgaSAtIDEpLCBwZXJjZW50QW5pbWF0aW9uKSArIG9mZnNldCA6IGNsaXBwZWREdXJhdGlvbiArIG9mZnNldDtcbiAgfVxuXG4gIHJldHVybiBwb3NpdGlvbiA9PSBudWxsID8gY2xpcHBlZER1cmF0aW9uIDogK3Bvc2l0aW9uO1xufSxcbiAgICBfY3JlYXRlVHdlZW5UeXBlID0gZnVuY3Rpb24gX2NyZWF0ZVR3ZWVuVHlwZSh0eXBlLCBwYXJhbXMsIHRpbWVsaW5lKSB7XG4gIHZhciBpc0xlZ2FjeSA9IF9pc051bWJlcihwYXJhbXNbMV0pLFxuICAgICAgdmFyc0luZGV4ID0gKGlzTGVnYWN5ID8gMiA6IDEpICsgKHR5cGUgPCAyID8gMCA6IDEpLFxuICAgICAgdmFycyA9IHBhcmFtc1t2YXJzSW5kZXhdLFxuICAgICAgaXJWYXJzLFxuICAgICAgcGFyZW50O1xuXG4gIGlzTGVnYWN5ICYmICh2YXJzLmR1cmF0aW9uID0gcGFyYW1zWzFdKTtcbiAgdmFycy5wYXJlbnQgPSB0aW1lbGluZTtcblxuICBpZiAodHlwZSkge1xuICAgIGlyVmFycyA9IHZhcnM7XG4gICAgcGFyZW50ID0gdGltZWxpbmU7XG5cbiAgICB3aGlsZSAocGFyZW50ICYmICEoXCJpbW1lZGlhdGVSZW5kZXJcIiBpbiBpclZhcnMpKSB7XG4gICAgICAvLyBpbmhlcml0YW5jZSBoYXNuJ3QgaGFwcGVuZWQgeWV0LCBidXQgc29tZW9uZSBtYXkgaGF2ZSBzZXQgYSBkZWZhdWx0IGluIGFuIGFuY2VzdG9yIHRpbWVsaW5lLiBXZSBjb3VsZCBkbyB2YXJzLmltbWVkaWF0ZVJlbmRlciA9IF9pc05vdEZhbHNlKF9pbmhlcml0RGVmYXVsdHModmFycykuaW1tZWRpYXRlUmVuZGVyKSBidXQgdGhhdCdkIGV4YWN0IGEgc2xpZ2h0IHBlcmZvcm1hbmNlIHBlbmFsdHkgYmVjYXVzZSBfaW5oZXJpdERlZmF1bHRzKCkgYWxzbyBydW5zIGluIHRoZSBUd2VlbiBjb25zdHJ1Y3Rvci4gV2UncmUgcGF5aW5nIGEgc21hbGwga2IgcHJpY2UgaGVyZSB0byBnYWluIHNwZWVkLlxuICAgICAgaXJWYXJzID0gcGFyZW50LnZhcnMuZGVmYXVsdHMgfHwge307XG4gICAgICBwYXJlbnQgPSBfaXNOb3RGYWxzZShwYXJlbnQudmFycy5pbmhlcml0KSAmJiBwYXJlbnQucGFyZW50O1xuICAgIH1cblxuICAgIHZhcnMuaW1tZWRpYXRlUmVuZGVyID0gX2lzTm90RmFsc2UoaXJWYXJzLmltbWVkaWF0ZVJlbmRlcik7XG4gICAgdHlwZSA8IDIgPyB2YXJzLnJ1bkJhY2t3YXJkcyA9IDEgOiB2YXJzLnN0YXJ0QXQgPSBwYXJhbXNbdmFyc0luZGV4IC0gMV07IC8vIFwiZnJvbVwiIHZhcnNcbiAgfVxuXG4gIHJldHVybiBuZXcgVHdlZW4ocGFyYW1zWzBdLCB2YXJzLCBwYXJhbXNbdmFyc0luZGV4ICsgMV0pO1xufSxcbiAgICBfY29uZGl0aW9uYWxSZXR1cm4gPSBmdW5jdGlvbiBfY29uZGl0aW9uYWxSZXR1cm4odmFsdWUsIGZ1bmMpIHtcbiAgcmV0dXJuIHZhbHVlIHx8IHZhbHVlID09PSAwID8gZnVuYyh2YWx1ZSkgOiBmdW5jO1xufSxcbiAgICBfY2xhbXAgPSBmdW5jdGlvbiBfY2xhbXAobWluLCBtYXgsIHZhbHVlKSB7XG4gIHJldHVybiB2YWx1ZSA8IG1pbiA/IG1pbiA6IHZhbHVlID4gbWF4ID8gbWF4IDogdmFsdWU7XG59LFxuICAgIGdldFVuaXQgPSBmdW5jdGlvbiBnZXRVbml0KHZhbHVlLCB2KSB7XG4gIHJldHVybiAhX2lzU3RyaW5nKHZhbHVlKSB8fCAhKHYgPSBfdW5pdEV4cC5leGVjKHZhbHVlKSkgPyBcIlwiIDogdlsxXTtcbn0sXG4gICAgLy8gbm90ZTogcHJvdGVjdCBhZ2FpbnN0IHBhZGRlZCBudW1iZXJzIGFzIHN0cmluZ3MsIGxpa2UgXCIxMDAuMTAwXCIuIFRoYXQgc2hvdWxkbid0IHJldHVybiBcIjAwXCIgYXMgdGhlIHVuaXQuIElmIGl0J3MgbnVtZXJpYywgcmV0dXJuIG5vIHVuaXQuXG5jbGFtcCA9IGZ1bmN0aW9uIGNsYW1wKG1pbiwgbWF4LCB2YWx1ZSkge1xuICByZXR1cm4gX2NvbmRpdGlvbmFsUmV0dXJuKHZhbHVlLCBmdW5jdGlvbiAodikge1xuICAgIHJldHVybiBfY2xhbXAobWluLCBtYXgsIHYpO1xuICB9KTtcbn0sXG4gICAgX3NsaWNlID0gW10uc2xpY2UsXG4gICAgX2lzQXJyYXlMaWtlID0gZnVuY3Rpb24gX2lzQXJyYXlMaWtlKHZhbHVlLCBub25FbXB0eSkge1xuICByZXR1cm4gdmFsdWUgJiYgX2lzT2JqZWN0KHZhbHVlKSAmJiBcImxlbmd0aFwiIGluIHZhbHVlICYmICghbm9uRW1wdHkgJiYgIXZhbHVlLmxlbmd0aCB8fCB2YWx1ZS5sZW5ndGggLSAxIGluIHZhbHVlICYmIF9pc09iamVjdCh2YWx1ZVswXSkpICYmICF2YWx1ZS5ub2RlVHlwZSAmJiB2YWx1ZSAhPT0gX3dpbjtcbn0sXG4gICAgX2ZsYXR0ZW4gPSBmdW5jdGlvbiBfZmxhdHRlbihhciwgbGVhdmVTdHJpbmdzLCBhY2N1bXVsYXRvcikge1xuICBpZiAoYWNjdW11bGF0b3IgPT09IHZvaWQgMCkge1xuICAgIGFjY3VtdWxhdG9yID0gW107XG4gIH1cblxuICByZXR1cm4gYXIuZm9yRWFjaChmdW5jdGlvbiAodmFsdWUpIHtcbiAgICB2YXIgX2FjY3VtdWxhdG9yO1xuXG4gICAgcmV0dXJuIF9pc1N0cmluZyh2YWx1ZSkgJiYgIWxlYXZlU3RyaW5ncyB8fCBfaXNBcnJheUxpa2UodmFsdWUsIDEpID8gKF9hY2N1bXVsYXRvciA9IGFjY3VtdWxhdG9yKS5wdXNoLmFwcGx5KF9hY2N1bXVsYXRvciwgdG9BcnJheSh2YWx1ZSkpIDogYWNjdW11bGF0b3IucHVzaCh2YWx1ZSk7XG4gIH0pIHx8IGFjY3VtdWxhdG9yO1xufSxcbiAgICAvLyB0YWtlcyBhbnkgdmFsdWUgYW5kIHJldHVybnMgYW4gQXJyYXkuIElmIGl0J3MgYSBzdHJpbmcgKGFuZCBsZWF2ZVN0cmluZ3MgaXNuJ3QgdHJ1ZSksIGl0J2xsIHVzZSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKCkgYW5kIGNvbnZlcnQgdGhhdCB0byBhbiBhcnJheS4gSXQnbGwgYWxzbyBhY2NlcHQgaXRlcmFibGVzIGxpa2UgalF1ZXJ5IG9iamVjdHMuXG50b0FycmF5ID0gZnVuY3Rpb24gdG9BcnJheSh2YWx1ZSwgc2NvcGUsIGxlYXZlU3RyaW5ncykge1xuICByZXR1cm4gX2NvbnRleHQgJiYgIXNjb3BlICYmIF9jb250ZXh0LnNlbGVjdG9yID8gX2NvbnRleHQuc2VsZWN0b3IodmFsdWUpIDogX2lzU3RyaW5nKHZhbHVlKSAmJiAhbGVhdmVTdHJpbmdzICYmIChfY29yZUluaXR0ZWQgfHwgIV93YWtlKCkpID8gX3NsaWNlLmNhbGwoKHNjb3BlIHx8IF9kb2MpLnF1ZXJ5U2VsZWN0b3JBbGwodmFsdWUpLCAwKSA6IF9pc0FycmF5KHZhbHVlKSA/IF9mbGF0dGVuKHZhbHVlLCBsZWF2ZVN0cmluZ3MpIDogX2lzQXJyYXlMaWtlKHZhbHVlKSA/IF9zbGljZS5jYWxsKHZhbHVlLCAwKSA6IHZhbHVlID8gW3ZhbHVlXSA6IFtdO1xufSxcbiAgICBzZWxlY3RvciA9IGZ1bmN0aW9uIHNlbGVjdG9yKHZhbHVlKSB7XG4gIHZhbHVlID0gdG9BcnJheSh2YWx1ZSlbMF0gfHwgX3dhcm4oXCJJbnZhbGlkIHNjb3BlXCIpIHx8IHt9O1xuICByZXR1cm4gZnVuY3Rpb24gKHYpIHtcbiAgICB2YXIgZWwgPSB2YWx1ZS5jdXJyZW50IHx8IHZhbHVlLm5hdGl2ZUVsZW1lbnQgfHwgdmFsdWU7XG4gICAgcmV0dXJuIHRvQXJyYXkodiwgZWwucXVlcnlTZWxlY3RvckFsbCA/IGVsIDogZWwgPT09IHZhbHVlID8gX3dhcm4oXCJJbnZhbGlkIHNjb3BlXCIpIHx8IF9kb2MuY3JlYXRlRWxlbWVudChcImRpdlwiKSA6IHZhbHVlKTtcbiAgfTtcbn0sXG4gICAgc2h1ZmZsZSA9IGZ1bmN0aW9uIHNodWZmbGUoYSkge1xuICByZXR1cm4gYS5zb3J0KGZ1bmN0aW9uICgpIHtcbiAgICByZXR1cm4gLjUgLSBNYXRoLnJhbmRvbSgpO1xuICB9KTtcbn0sXG4gICAgLy8gYWx0ZXJuYXRpdmUgdGhhdCdzIGEgYml0IGZhc3RlciBhbmQgbW9yZSByZWxpYWJseSBkaXZlcnNlIGJ1dCBiaWdnZXI6ICAgZm9yIChsZXQgaiwgdiwgaSA9IGEubGVuZ3RoOyBpOyBqID0gKE1hdGgucmFuZG9tKCkgKiBpKSB8IDAsIHYgPSBhWy0taV0sIGFbaV0gPSBhW2pdLCBhW2pdID0gdik7IHJldHVybiBhO1xuLy8gZm9yIGRpc3RyaWJ1dGluZyB2YWx1ZXMgYWNyb3NzIGFuIEFycmF5LiBDYW4gYWNjZXB0IGEgbnVtYmVyLCBhIGZ1bmN0aW9uIG9yIChtb3N0IGNvbW1vbmx5KSBhbiBvYmplY3Qgd2hpY2ggY2FuIGNvbnRhaW4gdGhlIGZvbGxvd2luZyBwcm9wZXJ0aWVzOiB7YmFzZSwgYW1vdW50LCBmcm9tLCBlYXNlLCBncmlkLCBheGlzLCBsZW5ndGgsIGVhY2h9LiBSZXR1cm5zIGEgZnVuY3Rpb24gdGhhdCBleHBlY3RzIHRoZSBmb2xsb3dpbmcgcGFyYW1ldGVyczogaW5kZXgsIHRhcmdldCwgYXJyYXkuXG5kaXN0cmlidXRlID0gZnVuY3Rpb24gZGlzdHJpYnV0ZSh2KSB7XG4gIGlmIChfaXNGdW5jdGlvbih2KSkge1xuICAgIHJldHVybiB2O1xuICB9XG5cbiAgdmFyIHZhcnMgPSBfaXNPYmplY3QodikgPyB2IDoge1xuICAgIGVhY2g6IHZcbiAgfSxcbiAgICAgIC8vbjoxIGlzIGp1c3QgdG8gaW5kaWNhdGUgdiB3YXMgYSBudW1iZXI7IHdlIGxldmVyYWdlIHRoYXQgbGF0ZXIgdG8gc2V0IHYgYWNjb3JkaW5nIHRvIHRoZSBsZW5ndGggd2UgZ2V0LiBJZiBhIG51bWJlciBpcyBwYXNzZWQgaW4sIHdlIHRyZWF0IGl0IGxpa2UgdGhlIG9sZCBzdGFnZ2VyIHZhbHVlIHdoZXJlIDAuMSwgZm9yIGV4YW1wbGUsIHdvdWxkIG1lYW4gdGhhdCB0aGluZ3Mgd291bGQgYmUgZGlzdHJpYnV0ZWQgd2l0aCAwLjEgYmV0d2VlbiBlYWNoIGVsZW1lbnQgaW4gdGhlIGFycmF5IHJhdGhlciB0aGFuIGEgdG90YWwgXCJhbW91bnRcIiB0aGF0J3MgY2h1bmtlZCBvdXQgYW1vbmcgdGhlbSBhbGwuXG4gIGVhc2UgPSBfcGFyc2VFYXNlKHZhcnMuZWFzZSksXG4gICAgICBmcm9tID0gdmFycy5mcm9tIHx8IDAsXG4gICAgICBiYXNlID0gcGFyc2VGbG9hdCh2YXJzLmJhc2UpIHx8IDAsXG4gICAgICBjYWNoZSA9IHt9LFxuICAgICAgaXNEZWNpbWFsID0gZnJvbSA+IDAgJiYgZnJvbSA8IDEsXG4gICAgICByYXRpb3MgPSBpc05hTihmcm9tKSB8fCBpc0RlY2ltYWwsXG4gICAgICBheGlzID0gdmFycy5heGlzLFxuICAgICAgcmF0aW9YID0gZnJvbSxcbiAgICAgIHJhdGlvWSA9IGZyb207XG5cbiAgaWYgKF9pc1N0cmluZyhmcm9tKSkge1xuICAgIHJhdGlvWCA9IHJhdGlvWSA9IHtcbiAgICAgIGNlbnRlcjogLjUsXG4gICAgICBlZGdlczogLjUsXG4gICAgICBlbmQ6IDFcbiAgICB9W2Zyb21dIHx8IDA7XG4gIH0gZWxzZSBpZiAoIWlzRGVjaW1hbCAmJiByYXRpb3MpIHtcbiAgICByYXRpb1ggPSBmcm9tWzBdO1xuICAgIHJhdGlvWSA9IGZyb21bMV07XG4gIH1cblxuICByZXR1cm4gZnVuY3Rpb24gKGksIHRhcmdldCwgYSkge1xuICAgIHZhciBsID0gKGEgfHwgdmFycykubGVuZ3RoLFxuICAgICAgICBkaXN0YW5jZXMgPSBjYWNoZVtsXSxcbiAgICAgICAgb3JpZ2luWCxcbiAgICAgICAgb3JpZ2luWSxcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgZCxcbiAgICAgICAgaixcbiAgICAgICAgbWF4LFxuICAgICAgICBtaW4sXG4gICAgICAgIHdyYXBBdDtcblxuICAgIGlmICghZGlzdGFuY2VzKSB7XG4gICAgICB3cmFwQXQgPSB2YXJzLmdyaWQgPT09IFwiYXV0b1wiID8gMCA6ICh2YXJzLmdyaWQgfHwgWzEsIF9iaWdOdW1dKVsxXTtcblxuICAgICAgaWYgKCF3cmFwQXQpIHtcbiAgICAgICAgbWF4ID0gLV9iaWdOdW07XG5cbiAgICAgICAgd2hpbGUgKG1heCA8IChtYXggPSBhW3dyYXBBdCsrXS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKS5sZWZ0KSAmJiB3cmFwQXQgPCBsKSB7fVxuXG4gICAgICAgIHdyYXBBdCA8IGwgJiYgd3JhcEF0LS07XG4gICAgICB9XG5cbiAgICAgIGRpc3RhbmNlcyA9IGNhY2hlW2xdID0gW107XG4gICAgICBvcmlnaW5YID0gcmF0aW9zID8gTWF0aC5taW4od3JhcEF0LCBsKSAqIHJhdGlvWCAtIC41IDogZnJvbSAlIHdyYXBBdDtcbiAgICAgIG9yaWdpblkgPSB3cmFwQXQgPT09IF9iaWdOdW0gPyAwIDogcmF0aW9zID8gbCAqIHJhdGlvWSAvIHdyYXBBdCAtIC41IDogZnJvbSAvIHdyYXBBdCB8IDA7XG4gICAgICBtYXggPSAwO1xuICAgICAgbWluID0gX2JpZ051bTtcblxuICAgICAgZm9yIChqID0gMDsgaiA8IGw7IGorKykge1xuICAgICAgICB4ID0gaiAlIHdyYXBBdCAtIG9yaWdpblg7XG4gICAgICAgIHkgPSBvcmlnaW5ZIC0gKGogLyB3cmFwQXQgfCAwKTtcbiAgICAgICAgZGlzdGFuY2VzW2pdID0gZCA9ICFheGlzID8gX3NxcnQoeCAqIHggKyB5ICogeSkgOiBNYXRoLmFicyhheGlzID09PSBcInlcIiA/IHkgOiB4KTtcbiAgICAgICAgZCA+IG1heCAmJiAobWF4ID0gZCk7XG4gICAgICAgIGQgPCBtaW4gJiYgKG1pbiA9IGQpO1xuICAgICAgfVxuXG4gICAgICBmcm9tID09PSBcInJhbmRvbVwiICYmIHNodWZmbGUoZGlzdGFuY2VzKTtcbiAgICAgIGRpc3RhbmNlcy5tYXggPSBtYXggLSBtaW47XG4gICAgICBkaXN0YW5jZXMubWluID0gbWluO1xuICAgICAgZGlzdGFuY2VzLnYgPSBsID0gKHBhcnNlRmxvYXQodmFycy5hbW91bnQpIHx8IHBhcnNlRmxvYXQodmFycy5lYWNoKSAqICh3cmFwQXQgPiBsID8gbCAtIDEgOiAhYXhpcyA/IE1hdGgubWF4KHdyYXBBdCwgbCAvIHdyYXBBdCkgOiBheGlzID09PSBcInlcIiA/IGwgLyB3cmFwQXQgOiB3cmFwQXQpIHx8IDApICogKGZyb20gPT09IFwiZWRnZXNcIiA/IC0xIDogMSk7XG4gICAgICBkaXN0YW5jZXMuYiA9IGwgPCAwID8gYmFzZSAtIGwgOiBiYXNlO1xuICAgICAgZGlzdGFuY2VzLnUgPSBnZXRVbml0KHZhcnMuYW1vdW50IHx8IHZhcnMuZWFjaCkgfHwgMDsgLy91bml0XG5cbiAgICAgIGVhc2UgPSBlYXNlICYmIGwgPCAwID8gX2ludmVydEVhc2UoZWFzZSkgOiBlYXNlO1xuICAgIH1cblxuICAgIGwgPSAoZGlzdGFuY2VzW2ldIC0gZGlzdGFuY2VzLm1pbikgLyBkaXN0YW5jZXMubWF4IHx8IDA7XG4gICAgcmV0dXJuIF9yb3VuZFByZWNpc2UoZGlzdGFuY2VzLmIgKyAoZWFzZSA/IGVhc2UobCkgOiBsKSAqIGRpc3RhbmNlcy52KSArIGRpc3RhbmNlcy51OyAvL3JvdW5kIGluIG9yZGVyIHRvIHdvcmsgYXJvdW5kIGZsb2F0aW5nIHBvaW50IGVycm9yc1xuICB9O1xufSxcbiAgICBfcm91bmRNb2RpZmllciA9IGZ1bmN0aW9uIF9yb3VuZE1vZGlmaWVyKHYpIHtcbiAgLy9wYXNzIGluIDAuMSBnZXQgYSBmdW5jdGlvbiB0aGF0J2xsIHJvdW5kIHRvIHRoZSBuZWFyZXN0IHRlbnRoLCBvciA1IHRvIHJvdW5kIHRvIHRoZSBjbG9zZXN0IDUsIG9yIDAuMDAxIHRvIHRoZSBjbG9zZXN0IDEwMDB0aCwgZXRjLlxuICB2YXIgcCA9IE1hdGgucG93KDEwLCAoKHYgKyBcIlwiKS5zcGxpdChcIi5cIilbMV0gfHwgXCJcIikubGVuZ3RoKTsgLy90byBhdm9pZCBmbG9hdGluZyBwb2ludCBtYXRoIGVycm9ycyAobGlrZSAyNCAqIDAuMSA9PSAyLjQwMDAwMDAwMDAwMDAwMDQpLCB3ZSBjaG9wIG9mZiBhdCBhIHNwZWNpZmljIG51bWJlciBvZiBkZWNpbWFsIHBsYWNlcyAobXVjaCBmYXN0ZXIgdGhhbiB0b0ZpeGVkKCkpXG5cbiAgcmV0dXJuIGZ1bmN0aW9uIChyYXcpIHtcbiAgICB2YXIgbiA9IF9yb3VuZFByZWNpc2UoTWF0aC5yb3VuZChwYXJzZUZsb2F0KHJhdykgLyB2KSAqIHYgKiBwKTtcblxuICAgIHJldHVybiAobiAtIG4gJSAxKSAvIHAgKyAoX2lzTnVtYmVyKHJhdykgPyAwIDogZ2V0VW5pdChyYXcpKTsgLy8gbiAtIG4gJSAxIHJlcGxhY2VzIE1hdGguZmxvb3IoKSBpbiBvcmRlciB0byBoYW5kbGUgbmVnYXRpdmUgdmFsdWVzIHByb3Blcmx5LiBGb3IgZXhhbXBsZSwgTWF0aC5mbG9vcigtMTUwLjAwMDAwMDAwMDAwMDAzKSBpcyAxNTEhXG4gIH07XG59LFxuICAgIHNuYXAgPSBmdW5jdGlvbiBzbmFwKHNuYXBUbywgdmFsdWUpIHtcbiAgdmFyIGlzQXJyYXkgPSBfaXNBcnJheShzbmFwVG8pLFxuICAgICAgcmFkaXVzLFxuICAgICAgaXMyRDtcblxuICBpZiAoIWlzQXJyYXkgJiYgX2lzT2JqZWN0KHNuYXBUbykpIHtcbiAgICByYWRpdXMgPSBpc0FycmF5ID0gc25hcFRvLnJhZGl1cyB8fCBfYmlnTnVtO1xuXG4gICAgaWYgKHNuYXBUby52YWx1ZXMpIHtcbiAgICAgIHNuYXBUbyA9IHRvQXJyYXkoc25hcFRvLnZhbHVlcyk7XG5cbiAgICAgIGlmIChpczJEID0gIV9pc051bWJlcihzbmFwVG9bMF0pKSB7XG4gICAgICAgIHJhZGl1cyAqPSByYWRpdXM7IC8vcGVyZm9ybWFuY2Ugb3B0aW1pemF0aW9uIHNvIHdlIGRvbid0IGhhdmUgdG8gTWF0aC5zcXJ0KCkgaW4gdGhlIGxvb3AuXG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHNuYXBUbyA9IF9yb3VuZE1vZGlmaWVyKHNuYXBUby5pbmNyZW1lbnQpO1xuICAgIH1cbiAgfVxuXG4gIHJldHVybiBfY29uZGl0aW9uYWxSZXR1cm4odmFsdWUsICFpc0FycmF5ID8gX3JvdW5kTW9kaWZpZXIoc25hcFRvKSA6IF9pc0Z1bmN0aW9uKHNuYXBUbykgPyBmdW5jdGlvbiAocmF3KSB7XG4gICAgaXMyRCA9IHNuYXBUbyhyYXcpO1xuICAgIHJldHVybiBNYXRoLmFicyhpczJEIC0gcmF3KSA8PSByYWRpdXMgPyBpczJEIDogcmF3O1xuICB9IDogZnVuY3Rpb24gKHJhdykge1xuICAgIHZhciB4ID0gcGFyc2VGbG9hdChpczJEID8gcmF3LnggOiByYXcpLFxuICAgICAgICB5ID0gcGFyc2VGbG9hdChpczJEID8gcmF3LnkgOiAwKSxcbiAgICAgICAgbWluID0gX2JpZ051bSxcbiAgICAgICAgY2xvc2VzdCA9IDAsXG4gICAgICAgIGkgPSBzbmFwVG8ubGVuZ3RoLFxuICAgICAgICBkeCxcbiAgICAgICAgZHk7XG5cbiAgICB3aGlsZSAoaS0tKSB7XG4gICAgICBpZiAoaXMyRCkge1xuICAgICAgICBkeCA9IHNuYXBUb1tpXS54IC0geDtcbiAgICAgICAgZHkgPSBzbmFwVG9baV0ueSAtIHk7XG4gICAgICAgIGR4ID0gZHggKiBkeCArIGR5ICogZHk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBkeCA9IE1hdGguYWJzKHNuYXBUb1tpXSAtIHgpO1xuICAgICAgfVxuXG4gICAgICBpZiAoZHggPCBtaW4pIHtcbiAgICAgICAgbWluID0gZHg7XG4gICAgICAgIGNsb3Nlc3QgPSBpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNsb3Nlc3QgPSAhcmFkaXVzIHx8IG1pbiA8PSByYWRpdXMgPyBzbmFwVG9bY2xvc2VzdF0gOiByYXc7XG4gICAgcmV0dXJuIGlzMkQgfHwgY2xvc2VzdCA9PT0gcmF3IHx8IF9pc051bWJlcihyYXcpID8gY2xvc2VzdCA6IGNsb3Nlc3QgKyBnZXRVbml0KHJhdyk7XG4gIH0pO1xufSxcbiAgICByYW5kb20gPSBmdW5jdGlvbiByYW5kb20obWluLCBtYXgsIHJvdW5kaW5nSW5jcmVtZW50LCByZXR1cm5GdW5jdGlvbikge1xuICByZXR1cm4gX2NvbmRpdGlvbmFsUmV0dXJuKF9pc0FycmF5KG1pbikgPyAhbWF4IDogcm91bmRpbmdJbmNyZW1lbnQgPT09IHRydWUgPyAhIShyb3VuZGluZ0luY3JlbWVudCA9IDApIDogIXJldHVybkZ1bmN0aW9uLCBmdW5jdGlvbiAoKSB7XG4gICAgcmV0dXJuIF9pc0FycmF5KG1pbikgPyBtaW5bfn4oTWF0aC5yYW5kb20oKSAqIG1pbi5sZW5ndGgpXSA6IChyb3VuZGluZ0luY3JlbWVudCA9IHJvdW5kaW5nSW5jcmVtZW50IHx8IDFlLTUpICYmIChyZXR1cm5GdW5jdGlvbiA9IHJvdW5kaW5nSW5jcmVtZW50IDwgMSA/IE1hdGgucG93KDEwLCAocm91bmRpbmdJbmNyZW1lbnQgKyBcIlwiKS5sZW5ndGggLSAyKSA6IDEpICYmIE1hdGguZmxvb3IoTWF0aC5yb3VuZCgobWluIC0gcm91bmRpbmdJbmNyZW1lbnQgLyAyICsgTWF0aC5yYW5kb20oKSAqIChtYXggLSBtaW4gKyByb3VuZGluZ0luY3JlbWVudCAqIC45OSkpIC8gcm91bmRpbmdJbmNyZW1lbnQpICogcm91bmRpbmdJbmNyZW1lbnQgKiByZXR1cm5GdW5jdGlvbikgLyByZXR1cm5GdW5jdGlvbjtcbiAgfSk7XG59LFxuICAgIHBpcGUgPSBmdW5jdGlvbiBwaXBlKCkge1xuICBmb3IgKHZhciBfbGVuID0gYXJndW1lbnRzLmxlbmd0aCwgZnVuY3Rpb25zID0gbmV3IEFycmF5KF9sZW4pLCBfa2V5ID0gMDsgX2tleSA8IF9sZW47IF9rZXkrKykge1xuICAgIGZ1bmN0aW9uc1tfa2V5XSA9IGFyZ3VtZW50c1tfa2V5XTtcbiAgfVxuXG4gIHJldHVybiBmdW5jdGlvbiAodmFsdWUpIHtcbiAgICByZXR1cm4gZnVuY3Rpb25zLnJlZHVjZShmdW5jdGlvbiAodiwgZikge1xuICAgICAgcmV0dXJuIGYodik7XG4gICAgfSwgdmFsdWUpO1xuICB9O1xufSxcbiAgICB1bml0aXplID0gZnVuY3Rpb24gdW5pdGl6ZShmdW5jLCB1bml0KSB7XG4gIHJldHVybiBmdW5jdGlvbiAodmFsdWUpIHtcbiAgICByZXR1cm4gZnVuYyhwYXJzZUZsb2F0KHZhbHVlKSkgKyAodW5pdCB8fCBnZXRVbml0KHZhbHVlKSk7XG4gIH07XG59LFxuICAgIG5vcm1hbGl6ZSA9IGZ1bmN0aW9uIG5vcm1hbGl6ZShtaW4sIG1heCwgdmFsdWUpIHtcbiAgcmV0dXJuIG1hcFJhbmdlKG1pbiwgbWF4LCAwLCAxLCB2YWx1ZSk7XG59LFxuICAgIF93cmFwQXJyYXkgPSBmdW5jdGlvbiBfd3JhcEFycmF5KGEsIHdyYXBwZXIsIHZhbHVlKSB7XG4gIHJldHVybiBfY29uZGl0aW9uYWxSZXR1cm4odmFsdWUsIGZ1bmN0aW9uIChpbmRleCkge1xuICAgIHJldHVybiBhW35+d3JhcHBlcihpbmRleCldO1xuICB9KTtcbn0sXG4gICAgd3JhcCA9IGZ1bmN0aW9uIHdyYXAobWluLCBtYXgsIHZhbHVlKSB7XG4gIC8vIE5PVEU6IHdyYXAoKSBDQU5OT1QgYmUgYW4gYXJyb3cgZnVuY3Rpb24hIEEgdmVyeSBvZGQgY29tcGlsaW5nIGJ1ZyBjYXVzZXMgcHJvYmxlbXMgKHVucmVsYXRlZCB0byBHU0FQKS5cbiAgdmFyIHJhbmdlID0gbWF4IC0gbWluO1xuICByZXR1cm4gX2lzQXJyYXkobWluKSA/IF93cmFwQXJyYXkobWluLCB3cmFwKDAsIG1pbi5sZW5ndGgpLCBtYXgpIDogX2NvbmRpdGlvbmFsUmV0dXJuKHZhbHVlLCBmdW5jdGlvbiAodmFsdWUpIHtcbiAgICByZXR1cm4gKHJhbmdlICsgKHZhbHVlIC0gbWluKSAlIHJhbmdlKSAlIHJhbmdlICsgbWluO1xuICB9KTtcbn0sXG4gICAgd3JhcFlveW8gPSBmdW5jdGlvbiB3cmFwWW95byhtaW4sIG1heCwgdmFsdWUpIHtcbiAgdmFyIHJhbmdlID0gbWF4IC0gbWluLFxuICAgICAgdG90YWwgPSByYW5nZSAqIDI7XG4gIHJldHVybiBfaXNBcnJheShtaW4pID8gX3dyYXBBcnJheShtaW4sIHdyYXBZb3lvKDAsIG1pbi5sZW5ndGggLSAxKSwgbWF4KSA6IF9jb25kaXRpb25hbFJldHVybih2YWx1ZSwgZnVuY3Rpb24gKHZhbHVlKSB7XG4gICAgdmFsdWUgPSAodG90YWwgKyAodmFsdWUgLSBtaW4pICUgdG90YWwpICUgdG90YWwgfHwgMDtcbiAgICByZXR1cm4gbWluICsgKHZhbHVlID4gcmFuZ2UgPyB0b3RhbCAtIHZhbHVlIDogdmFsdWUpO1xuICB9KTtcbn0sXG4gICAgX3JlcGxhY2VSYW5kb20gPSBmdW5jdGlvbiBfcmVwbGFjZVJhbmRvbShzKSB7XG4gIHJldHVybiBzLnJlcGxhY2UoX3JhbmRvbUV4cCwgZnVuY3Rpb24gKG1hdGNoKSB7XG4gICAgLy9yZXBsYWNlcyBhbGwgb2NjdXJyZW5jZXMgb2YgcmFuZG9tKC4uLikgaW4gYSBzdHJpbmcgd2l0aCB0aGUgY2FsY3VsYXRlZCByYW5kb20gdmFsdWUuIGNhbiBiZSBhIHJhbmdlIGxpa2UgcmFuZG9tKC0xMDAsIDEwMCwgNSkgb3IgYW4gYXJyYXkgbGlrZSByYW5kb20oWzAsIDEwMCwgNTAwXSlcbiAgICB2YXIgYXJJbmRleCA9IG1hdGNoLmluZGV4T2YoXCJbXCIpICsgMSxcbiAgICAgICAgdmFsdWVzID0gbWF0Y2guc3Vic3RyaW5nKGFySW5kZXggfHwgNywgYXJJbmRleCA/IG1hdGNoLmluZGV4T2YoXCJdXCIpIDogbWF0Y2gubGVuZ3RoIC0gMSkuc3BsaXQoX2NvbW1hRGVsaW1FeHApO1xuICAgIHJldHVybiByYW5kb20oYXJJbmRleCA/IHZhbHVlcyA6ICt2YWx1ZXNbMF0sIGFySW5kZXggPyAwIDogK3ZhbHVlc1sxXSwgK3ZhbHVlc1syXSB8fCAxZS01KTtcbiAgfSk7XG59LFxuICAgIG1hcFJhbmdlID0gZnVuY3Rpb24gbWFwUmFuZ2UoaW5NaW4sIGluTWF4LCBvdXRNaW4sIG91dE1heCwgdmFsdWUpIHtcbiAgdmFyIGluUmFuZ2UgPSBpbk1heCAtIGluTWluLFxuICAgICAgb3V0UmFuZ2UgPSBvdXRNYXggLSBvdXRNaW47XG4gIHJldHVybiBfY29uZGl0aW9uYWxSZXR1cm4odmFsdWUsIGZ1bmN0aW9uICh2YWx1ZSkge1xuICAgIHJldHVybiBvdXRNaW4gKyAoKHZhbHVlIC0gaW5NaW4pIC8gaW5SYW5nZSAqIG91dFJhbmdlIHx8IDApO1xuICB9KTtcbn0sXG4gICAgaW50ZXJwb2xhdGUgPSBmdW5jdGlvbiBpbnRlcnBvbGF0ZShzdGFydCwgZW5kLCBwcm9ncmVzcywgbXV0YXRlKSB7XG4gIHZhciBmdW5jID0gaXNOYU4oc3RhcnQgKyBlbmQpID8gMCA6IGZ1bmN0aW9uIChwKSB7XG4gICAgcmV0dXJuICgxIC0gcCkgKiBzdGFydCArIHAgKiBlbmQ7XG4gIH07XG5cbiAgaWYgKCFmdW5jKSB7XG4gICAgdmFyIGlzU3RyaW5nID0gX2lzU3RyaW5nKHN0YXJ0KSxcbiAgICAgICAgbWFzdGVyID0ge30sXG4gICAgICAgIHAsXG4gICAgICAgIGksXG4gICAgICAgIGludGVycG9sYXRvcnMsXG4gICAgICAgIGwsXG4gICAgICAgIGlsO1xuXG4gICAgcHJvZ3Jlc3MgPT09IHRydWUgJiYgKG11dGF0ZSA9IDEpICYmIChwcm9ncmVzcyA9IG51bGwpO1xuXG4gICAgaWYgKGlzU3RyaW5nKSB7XG4gICAgICBzdGFydCA9IHtcbiAgICAgICAgcDogc3RhcnRcbiAgICAgIH07XG4gICAgICBlbmQgPSB7XG4gICAgICAgIHA6IGVuZFxuICAgICAgfTtcbiAgICB9IGVsc2UgaWYgKF9pc0FycmF5KHN0YXJ0KSAmJiAhX2lzQXJyYXkoZW5kKSkge1xuICAgICAgaW50ZXJwb2xhdG9ycyA9IFtdO1xuICAgICAgbCA9IHN0YXJ0Lmxlbmd0aDtcbiAgICAgIGlsID0gbCAtIDI7XG5cbiAgICAgIGZvciAoaSA9IDE7IGkgPCBsOyBpKyspIHtcbiAgICAgICAgaW50ZXJwb2xhdG9ycy5wdXNoKGludGVycG9sYXRlKHN0YXJ0W2kgLSAxXSwgc3RhcnRbaV0pKTsgLy9idWlsZCB0aGUgaW50ZXJwb2xhdG9ycyB1cCBmcm9udCBhcyBhIHBlcmZvcm1hbmNlIG9wdGltaXphdGlvbiBzbyB0aGF0IHdoZW4gdGhlIGZ1bmN0aW9uIGlzIGNhbGxlZCBtYW55IHRpbWVzLCBpdCBjYW4ganVzdCByZXVzZSB0aGVtLlxuICAgICAgfVxuXG4gICAgICBsLS07XG5cbiAgICAgIGZ1bmMgPSBmdW5jdGlvbiBmdW5jKHApIHtcbiAgICAgICAgcCAqPSBsO1xuICAgICAgICB2YXIgaSA9IE1hdGgubWluKGlsLCB+fnApO1xuICAgICAgICByZXR1cm4gaW50ZXJwb2xhdG9yc1tpXShwIC0gaSk7XG4gICAgICB9O1xuXG4gICAgICBwcm9ncmVzcyA9IGVuZDtcbiAgICB9IGVsc2UgaWYgKCFtdXRhdGUpIHtcbiAgICAgIHN0YXJ0ID0gX21lcmdlKF9pc0FycmF5KHN0YXJ0KSA/IFtdIDoge30sIHN0YXJ0KTtcbiAgICB9XG5cbiAgICBpZiAoIWludGVycG9sYXRvcnMpIHtcbiAgICAgIGZvciAocCBpbiBlbmQpIHtcbiAgICAgICAgX2FkZFByb3BUd2Vlbi5jYWxsKG1hc3Rlciwgc3RhcnQsIHAsIFwiZ2V0XCIsIGVuZFtwXSk7XG4gICAgICB9XG5cbiAgICAgIGZ1bmMgPSBmdW5jdGlvbiBmdW5jKHApIHtcbiAgICAgICAgcmV0dXJuIF9yZW5kZXJQcm9wVHdlZW5zKHAsIG1hc3RlcikgfHwgKGlzU3RyaW5nID8gc3RhcnQucCA6IHN0YXJ0KTtcbiAgICAgIH07XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIF9jb25kaXRpb25hbFJldHVybihwcm9ncmVzcywgZnVuYyk7XG59LFxuICAgIF9nZXRMYWJlbEluRGlyZWN0aW9uID0gZnVuY3Rpb24gX2dldExhYmVsSW5EaXJlY3Rpb24odGltZWxpbmUsIGZyb21UaW1lLCBiYWNrd2FyZCkge1xuICAvL3VzZWQgZm9yIG5leHRMYWJlbCgpIGFuZCBwcmV2aW91c0xhYmVsKClcbiAgdmFyIGxhYmVscyA9IHRpbWVsaW5lLmxhYmVscyxcbiAgICAgIG1pbiA9IF9iaWdOdW0sXG4gICAgICBwLFxuICAgICAgZGlzdGFuY2UsXG4gICAgICBsYWJlbDtcblxuICBmb3IgKHAgaW4gbGFiZWxzKSB7XG4gICAgZGlzdGFuY2UgPSBsYWJlbHNbcF0gLSBmcm9tVGltZTtcblxuICAgIGlmIChkaXN0YW5jZSA8IDAgPT09ICEhYmFja3dhcmQgJiYgZGlzdGFuY2UgJiYgbWluID4gKGRpc3RhbmNlID0gTWF0aC5hYnMoZGlzdGFuY2UpKSkge1xuICAgICAgbGFiZWwgPSBwO1xuICAgICAgbWluID0gZGlzdGFuY2U7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIGxhYmVsO1xufSxcbiAgICBfY2FsbGJhY2sgPSBmdW5jdGlvbiBfY2FsbGJhY2soYW5pbWF0aW9uLCB0eXBlLCBleGVjdXRlTGF6eUZpcnN0KSB7XG4gIHZhciB2ID0gYW5pbWF0aW9uLnZhcnMsXG4gICAgICBjYWxsYmFjayA9IHZbdHlwZV0sXG4gICAgICBwcmV2Q29udGV4dCA9IF9jb250ZXh0LFxuICAgICAgY29udGV4dCA9IGFuaW1hdGlvbi5fY3R4LFxuICAgICAgcGFyYW1zLFxuICAgICAgc2NvcGUsXG4gICAgICByZXN1bHQ7XG5cbiAgaWYgKCFjYWxsYmFjaykge1xuICAgIHJldHVybjtcbiAgfVxuXG4gIHBhcmFtcyA9IHZbdHlwZSArIFwiUGFyYW1zXCJdO1xuICBzY29wZSA9IHYuY2FsbGJhY2tTY29wZSB8fCBhbmltYXRpb247XG4gIGV4ZWN1dGVMYXp5Rmlyc3QgJiYgX2xhenlUd2VlbnMubGVuZ3RoICYmIF9sYXp5UmVuZGVyKCk7IC8vaW4gY2FzZSByZW5kZXJpbmcgY2F1c2VkIGFueSB0d2VlbnMgdG8gbGF6eS1pbml0LCB3ZSBzaG91bGQgcmVuZGVyIHRoZW0gYmVjYXVzZSB0eXBpY2FsbHkgd2hlbiBhIHRpbWVsaW5lIGZpbmlzaGVzLCB1c2VycyBleHBlY3QgdGhpbmdzIHRvIGhhdmUgcmVuZGVyZWQgZnVsbHkuIEltYWdpbmUgYW4gb25VcGRhdGUgb24gYSB0aW1lbGluZSB0aGF0IHJlcG9ydHMvY2hlY2tzIHR3ZWVuZWQgdmFsdWVzLlxuXG4gIGNvbnRleHQgJiYgKF9jb250ZXh0ID0gY29udGV4dCk7XG4gIHJlc3VsdCA9IHBhcmFtcyA/IGNhbGxiYWNrLmFwcGx5KHNjb3BlLCBwYXJhbXMpIDogY2FsbGJhY2suY2FsbChzY29wZSk7XG4gIF9jb250ZXh0ID0gcHJldkNvbnRleHQ7XG4gIHJldHVybiByZXN1bHQ7XG59LFxuICAgIF9pbnRlcnJ1cHQgPSBmdW5jdGlvbiBfaW50ZXJydXB0KGFuaW1hdGlvbikge1xuICBfcmVtb3ZlRnJvbVBhcmVudChhbmltYXRpb24pO1xuXG4gIGFuaW1hdGlvbi5zY3JvbGxUcmlnZ2VyICYmIGFuaW1hdGlvbi5zY3JvbGxUcmlnZ2VyLmtpbGwoISFfcmV2ZXJ0aW5nKTtcbiAgYW5pbWF0aW9uLnByb2dyZXNzKCkgPCAxICYmIF9jYWxsYmFjayhhbmltYXRpb24sIFwib25JbnRlcnJ1cHRcIik7XG4gIHJldHVybiBhbmltYXRpb247XG59LFxuICAgIF9xdWlja1R3ZWVuLFxuICAgIF9yZWdpc3RlclBsdWdpblF1ZXVlID0gW10sXG4gICAgX2NyZWF0ZVBsdWdpbiA9IGZ1bmN0aW9uIF9jcmVhdGVQbHVnaW4oY29uZmlnKSB7XG4gIGlmICghY29uZmlnKSByZXR1cm47XG4gIGNvbmZpZyA9ICFjb25maWcubmFtZSAmJiBjb25maWdbXCJkZWZhdWx0XCJdIHx8IGNvbmZpZzsgLy8gVU1EIHBhY2thZ2luZyB3cmFwcyB0aGluZ3Mgb2RkbHksIHNvIGZvciBleGFtcGxlIE1vdGlvblBhdGhIZWxwZXIgYmVjb21lcyB7TW90aW9uUGF0aEhlbHBlcjpNb3Rpb25QYXRoSGVscGVyLCBkZWZhdWx0Ok1vdGlvblBhdGhIZWxwZXJ9LlxuXG4gIGlmIChfd2luZG93RXhpc3RzKCkgfHwgY29uZmlnLmhlYWRsZXNzKSB7XG4gICAgLy8gZWRnZSBjYXNlOiBzb21lIGJ1aWxkIHRvb2xzIG1heSBwYXNzIGluIGEgbnVsbC91bmRlZmluZWQgdmFsdWVcbiAgICB2YXIgbmFtZSA9IGNvbmZpZy5uYW1lLFxuICAgICAgICBpc0Z1bmMgPSBfaXNGdW5jdGlvbihjb25maWcpLFxuICAgICAgICBQbHVnaW4gPSBuYW1lICYmICFpc0Z1bmMgJiYgY29uZmlnLmluaXQgPyBmdW5jdGlvbiAoKSB7XG4gICAgICB0aGlzLl9wcm9wcyA9IFtdO1xuICAgIH0gOiBjb25maWcsXG4gICAgICAgIC8vaW4gY2FzZSBzb21lb25lIHBhc3NlcyBpbiBhbiBvYmplY3QgdGhhdCdzIG5vdCBhIHBsdWdpbiwgbGlrZSBDdXN0b21FYXNlXG4gICAgaW5zdGFuY2VEZWZhdWx0cyA9IHtcbiAgICAgIGluaXQ6IF9lbXB0eUZ1bmMsXG4gICAgICByZW5kZXI6IF9yZW5kZXJQcm9wVHdlZW5zLFxuICAgICAgYWRkOiBfYWRkUHJvcFR3ZWVuLFxuICAgICAga2lsbDogX2tpbGxQcm9wVHdlZW5zT2YsXG4gICAgICBtb2RpZmllcjogX2FkZFBsdWdpbk1vZGlmaWVyLFxuICAgICAgcmF3VmFyczogMFxuICAgIH0sXG4gICAgICAgIHN0YXRpY3MgPSB7XG4gICAgICB0YXJnZXRUZXN0OiAwLFxuICAgICAgZ2V0OiAwLFxuICAgICAgZ2V0U2V0dGVyOiBfZ2V0U2V0dGVyLFxuICAgICAgYWxpYXNlczoge30sXG4gICAgICByZWdpc3RlcjogMFxuICAgIH07XG5cbiAgICBfd2FrZSgpO1xuXG4gICAgaWYgKGNvbmZpZyAhPT0gUGx1Z2luKSB7XG4gICAgICBpZiAoX3BsdWdpbnNbbmFtZV0pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBfc2V0RGVmYXVsdHMoUGx1Z2luLCBfc2V0RGVmYXVsdHMoX2NvcHlFeGNsdWRpbmcoY29uZmlnLCBpbnN0YW5jZURlZmF1bHRzKSwgc3RhdGljcykpOyAvL3N0YXRpYyBtZXRob2RzXG5cblxuICAgICAgX21lcmdlKFBsdWdpbi5wcm90b3R5cGUsIF9tZXJnZShpbnN0YW5jZURlZmF1bHRzLCBfY29weUV4Y2x1ZGluZyhjb25maWcsIHN0YXRpY3MpKSk7IC8vaW5zdGFuY2UgbWV0aG9kc1xuXG5cbiAgICAgIF9wbHVnaW5zW1BsdWdpbi5wcm9wID0gbmFtZV0gPSBQbHVnaW47XG5cbiAgICAgIGlmIChjb25maWcudGFyZ2V0VGVzdCkge1xuICAgICAgICBfaGFybmVzc1BsdWdpbnMucHVzaChQbHVnaW4pO1xuXG4gICAgICAgIF9yZXNlcnZlZFByb3BzW25hbWVdID0gMTtcbiAgICAgIH1cblxuICAgICAgbmFtZSA9IChuYW1lID09PSBcImNzc1wiID8gXCJDU1NcIiA6IG5hbWUuY2hhckF0KDApLnRvVXBwZXJDYXNlKCkgKyBuYW1lLnN1YnN0cigxKSkgKyBcIlBsdWdpblwiOyAvL2ZvciB0aGUgZ2xvYmFsIG5hbWUuIFwibW90aW9uUGF0aFwiIHNob3VsZCBiZWNvbWUgTW90aW9uUGF0aFBsdWdpblxuICAgIH1cblxuICAgIF9hZGRHbG9iYWwobmFtZSwgUGx1Z2luKTtcblxuICAgIGNvbmZpZy5yZWdpc3RlciAmJiBjb25maWcucmVnaXN0ZXIoZ3NhcCwgUGx1Z2luLCBQcm9wVHdlZW4pO1xuICB9IGVsc2Uge1xuICAgIF9yZWdpc3RlclBsdWdpblF1ZXVlLnB1c2goY29uZmlnKTtcbiAgfVxufSxcblxuLypcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKiBDT0xPUlNcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKi9cbl8yNTUgPSAyNTUsXG4gICAgX2NvbG9yTG9va3VwID0ge1xuICBhcXVhOiBbMCwgXzI1NSwgXzI1NV0sXG4gIGxpbWU6IFswLCBfMjU1LCAwXSxcbiAgc2lsdmVyOiBbMTkyLCAxOTIsIDE5Ml0sXG4gIGJsYWNrOiBbMCwgMCwgMF0sXG4gIG1hcm9vbjogWzEyOCwgMCwgMF0sXG4gIHRlYWw6IFswLCAxMjgsIDEyOF0sXG4gIGJsdWU6IFswLCAwLCBfMjU1XSxcbiAgbmF2eTogWzAsIDAsIDEyOF0sXG4gIHdoaXRlOiBbXzI1NSwgXzI1NSwgXzI1NV0sXG4gIG9saXZlOiBbMTI4LCAxMjgsIDBdLFxuICB5ZWxsb3c6IFtfMjU1LCBfMjU1LCAwXSxcbiAgb3JhbmdlOiBbXzI1NSwgMTY1LCAwXSxcbiAgZ3JheTogWzEyOCwgMTI4LCAxMjhdLFxuICBwdXJwbGU6IFsxMjgsIDAsIDEyOF0sXG4gIGdyZWVuOiBbMCwgMTI4LCAwXSxcbiAgcmVkOiBbXzI1NSwgMCwgMF0sXG4gIHBpbms6IFtfMjU1LCAxOTIsIDIwM10sXG4gIGN5YW46IFswLCBfMjU1LCBfMjU1XSxcbiAgdHJhbnNwYXJlbnQ6IFtfMjU1LCBfMjU1LCBfMjU1LCAwXVxufSxcbiAgICAvLyBwb3NzaWJsZSBmdXR1cmUgaWRlYSB0byByZXBsYWNlIHRoZSBoYXJkLWNvZGVkIGNvbG9yIG5hbWUgdmFsdWVzIC0gcHV0IHRoaXMgaW4gdGhlIHRpY2tlci53YWtlKCkgd2hlcmUgd2Ugc2V0IHRoZSBfZG9jOlxuLy8gbGV0IGN0eCA9IF9kb2MuY3JlYXRlRWxlbWVudChcImNhbnZhc1wiKS5nZXRDb250ZXh0KFwiMmRcIik7XG4vLyBfZm9yRWFjaE5hbWUoXCJhcXVhLGxpbWUsc2lsdmVyLGJsYWNrLG1hcm9vbix0ZWFsLGJsdWUsbmF2eSx3aGl0ZSxvbGl2ZSx5ZWxsb3csb3JhbmdlLGdyYXkscHVycGxlLGdyZWVuLHJlZCxwaW5rLGN5YW5cIiwgY29sb3IgPT4ge2N0eC5maWxsU3R5bGUgPSBjb2xvcjsgX2NvbG9yTG9va3VwW2NvbG9yXSA9IHNwbGl0Q29sb3IoY3R4LmZpbGxTdHlsZSl9KTtcbl9odWUgPSBmdW5jdGlvbiBfaHVlKGgsIG0xLCBtMikge1xuICBoICs9IGggPCAwID8gMSA6IGggPiAxID8gLTEgOiAwO1xuICByZXR1cm4gKGggKiA2IDwgMSA/IG0xICsgKG0yIC0gbTEpICogaCAqIDYgOiBoIDwgLjUgPyBtMiA6IGggKiAzIDwgMiA/IG0xICsgKG0yIC0gbTEpICogKDIgLyAzIC0gaCkgKiA2IDogbTEpICogXzI1NSArIC41IHwgMDtcbn0sXG4gICAgc3BsaXRDb2xvciA9IGZ1bmN0aW9uIHNwbGl0Q29sb3IodiwgdG9IU0wsIGZvcmNlQWxwaGEpIHtcbiAgdmFyIGEgPSAhdiA/IF9jb2xvckxvb2t1cC5ibGFjayA6IF9pc051bWJlcih2KSA/IFt2ID4+IDE2LCB2ID4+IDggJiBfMjU1LCB2ICYgXzI1NV0gOiAwLFxuICAgICAgcixcbiAgICAgIGcsXG4gICAgICBiLFxuICAgICAgaCxcbiAgICAgIHMsXG4gICAgICBsLFxuICAgICAgbWF4LFxuICAgICAgbWluLFxuICAgICAgZCxcbiAgICAgIHdhc0hTTDtcblxuICBpZiAoIWEpIHtcbiAgICBpZiAodi5zdWJzdHIoLTEpID09PSBcIixcIikge1xuICAgICAgLy9zb21ldGltZXMgYSB0cmFpbGluZyBjb21tYSBpcyBpbmNsdWRlZCBhbmQgd2Ugc2hvdWxkIGNob3AgaXQgb2ZmICh0eXBpY2FsbHkgZnJvbSBhIGNvbW1hLWRlbGltaXRlZCBsaXN0IG9mIHZhbHVlcyBsaWtlIGEgdGV4dFNoYWRvdzpcIjJweCAycHggMnB4IGJsdWUsIDVweCA1cHggNXB4IHJnYigyNTUsMCwwKVwiIC0gaW4gdGhpcyBleGFtcGxlIFwiYmx1ZSxcIiBoYXMgYSB0cmFpbGluZyBjb21tYS4gV2UgY291bGQgc3RyaXAgaXQgb3V0IGluc2lkZSBwYXJzZUNvbXBsZXgoKSBidXQgd2UnZCBuZWVkIHRvIGRvIGl0IHRvIHRoZSBiZWdpbm5pbmcgYW5kIGVuZGluZyB2YWx1ZXMgcGx1cyBpdCB3b3VsZG4ndCBwcm92aWRlIHByb3RlY3Rpb24gZnJvbSBvdGhlciBwb3RlbnRpYWwgc2NlbmFyaW9zIGxpa2UgaWYgdGhlIHVzZXIgcGFzc2VzIGluIGEgc2ltaWxhciB2YWx1ZS5cbiAgICAgIHYgPSB2LnN1YnN0cigwLCB2Lmxlbmd0aCAtIDEpO1xuICAgIH1cblxuICAgIGlmIChfY29sb3JMb29rdXBbdl0pIHtcbiAgICAgIGEgPSBfY29sb3JMb29rdXBbdl07XG4gICAgfSBlbHNlIGlmICh2LmNoYXJBdCgwKSA9PT0gXCIjXCIpIHtcbiAgICAgIGlmICh2Lmxlbmd0aCA8IDYpIHtcbiAgICAgICAgLy9mb3Igc2hvcnRoYW5kIGxpa2UgIzlGMCBvciAjOUYwRiAoY291bGQgaGF2ZSBhbHBoYSlcbiAgICAgICAgciA9IHYuY2hhckF0KDEpO1xuICAgICAgICBnID0gdi5jaGFyQXQoMik7XG4gICAgICAgIGIgPSB2LmNoYXJBdCgzKTtcbiAgICAgICAgdiA9IFwiI1wiICsgciArIHIgKyBnICsgZyArIGIgKyBiICsgKHYubGVuZ3RoID09PSA1ID8gdi5jaGFyQXQoNCkgKyB2LmNoYXJBdCg0KSA6IFwiXCIpO1xuICAgICAgfVxuXG4gICAgICBpZiAodi5sZW5ndGggPT09IDkpIHtcbiAgICAgICAgLy8gaGV4IHdpdGggYWxwaGEsIGxpa2UgI2ZkNWU1M2ZmXG4gICAgICAgIGEgPSBwYXJzZUludCh2LnN1YnN0cigxLCA2KSwgMTYpO1xuICAgICAgICByZXR1cm4gW2EgPj4gMTYsIGEgPj4gOCAmIF8yNTUsIGEgJiBfMjU1LCBwYXJzZUludCh2LnN1YnN0cig3KSwgMTYpIC8gMjU1XTtcbiAgICAgIH1cblxuICAgICAgdiA9IHBhcnNlSW50KHYuc3Vic3RyKDEpLCAxNik7XG4gICAgICBhID0gW3YgPj4gMTYsIHYgPj4gOCAmIF8yNTUsIHYgJiBfMjU1XTtcbiAgICB9IGVsc2UgaWYgKHYuc3Vic3RyKDAsIDMpID09PSBcImhzbFwiKSB7XG4gICAgICBhID0gd2FzSFNMID0gdi5tYXRjaChfc3RyaWN0TnVtRXhwKTtcblxuICAgICAgaWYgKCF0b0hTTCkge1xuICAgICAgICBoID0gK2FbMF0gJSAzNjAgLyAzNjA7XG4gICAgICAgIHMgPSArYVsxXSAvIDEwMDtcbiAgICAgICAgbCA9ICthWzJdIC8gMTAwO1xuICAgICAgICBnID0gbCA8PSAuNSA/IGwgKiAocyArIDEpIDogbCArIHMgLSBsICogcztcbiAgICAgICAgciA9IGwgKiAyIC0gZztcbiAgICAgICAgYS5sZW5ndGggPiAzICYmIChhWzNdICo9IDEpOyAvL2Nhc3QgYXMgbnVtYmVyXG5cbiAgICAgICAgYVswXSA9IF9odWUoaCArIDEgLyAzLCByLCBnKTtcbiAgICAgICAgYVsxXSA9IF9odWUoaCwgciwgZyk7XG4gICAgICAgIGFbMl0gPSBfaHVlKGggLSAxIC8gMywgciwgZyk7XG4gICAgICB9IGVsc2UgaWYgKH52LmluZGV4T2YoXCI9XCIpKSB7XG4gICAgICAgIC8vaWYgcmVsYXRpdmUgdmFsdWVzIGFyZSBmb3VuZCwganVzdCByZXR1cm4gdGhlIHJhdyBzdHJpbmdzIHdpdGggdGhlIHJlbGF0aXZlIHByZWZpeGVzIGluIHBsYWNlLlxuICAgICAgICBhID0gdi5tYXRjaChfbnVtRXhwKTtcbiAgICAgICAgZm9yY2VBbHBoYSAmJiBhLmxlbmd0aCA8IDQgJiYgKGFbM10gPSAxKTtcbiAgICAgICAgcmV0dXJuIGE7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGEgPSB2Lm1hdGNoKF9zdHJpY3ROdW1FeHApIHx8IF9jb2xvckxvb2t1cC50cmFuc3BhcmVudDtcbiAgICB9XG5cbiAgICBhID0gYS5tYXAoTnVtYmVyKTtcbiAgfVxuXG4gIGlmICh0b0hTTCAmJiAhd2FzSFNMKSB7XG4gICAgciA9IGFbMF0gLyBfMjU1O1xuICAgIGcgPSBhWzFdIC8gXzI1NTtcbiAgICBiID0gYVsyXSAvIF8yNTU7XG4gICAgbWF4ID0gTWF0aC5tYXgociwgZywgYik7XG4gICAgbWluID0gTWF0aC5taW4ociwgZywgYik7XG4gICAgbCA9IChtYXggKyBtaW4pIC8gMjtcblxuICAgIGlmIChtYXggPT09IG1pbikge1xuICAgICAgaCA9IHMgPSAwO1xuICAgIH0gZWxzZSB7XG4gICAgICBkID0gbWF4IC0gbWluO1xuICAgICAgcyA9IGwgPiAwLjUgPyBkIC8gKDIgLSBtYXggLSBtaW4pIDogZCAvIChtYXggKyBtaW4pO1xuICAgICAgaCA9IG1heCA9PT0gciA/IChnIC0gYikgLyBkICsgKGcgPCBiID8gNiA6IDApIDogbWF4ID09PSBnID8gKGIgLSByKSAvIGQgKyAyIDogKHIgLSBnKSAvIGQgKyA0O1xuICAgICAgaCAqPSA2MDtcbiAgICB9XG5cbiAgICBhWzBdID0gfn4oaCArIC41KTtcbiAgICBhWzFdID0gfn4ocyAqIDEwMCArIC41KTtcbiAgICBhWzJdID0gfn4obCAqIDEwMCArIC41KTtcbiAgfVxuXG4gIGZvcmNlQWxwaGEgJiYgYS5sZW5ndGggPCA0ICYmIChhWzNdID0gMSk7XG4gIHJldHVybiBhO1xufSxcbiAgICBfY29sb3JPcmRlckRhdGEgPSBmdW5jdGlvbiBfY29sb3JPcmRlckRhdGEodikge1xuICAvLyBzdHJpcHMgb3V0IHRoZSBjb2xvcnMgZnJvbSB0aGUgc3RyaW5nLCBmaW5kcyBhbGwgdGhlIG51bWVyaWMgc2xvdHMgKHdpdGggdW5pdHMpIGFuZCByZXR1cm5zIGFuIGFycmF5IG9mIHRob3NlLiBUaGUgQXJyYXkgYWxzbyBoYXMgYSBcImNcIiBwcm9wZXJ0eSB3aGljaCBpcyBhbiBBcnJheSBvZiB0aGUgaW5kZXggdmFsdWVzIHdoZXJlIHRoZSBjb2xvcnMgYmVsb25nLiBUaGlzIGlzIHRvIGhlbHAgd29yayBhcm91bmQgaXNzdWVzIHdoZXJlIHRoZXJlJ3MgYSBtaXMtbWF0Y2hlZCBvcmRlciBvZiBjb2xvci9udW1lcmljIGRhdGEgbGlrZSBkcm9wLXNoYWRvdygjZjAwIDBweCAxcHggMnB4KSBhbmQgZHJvcC1zaGFkb3coMHggMXB4IDJweCAjZjAwKS4gVGhpcyBpcyBiYXNpY2FsbHkgYSBoZWxwZXIgZnVuY3Rpb24gdXNlZCBpbiBfZm9ybWF0Q29sb3JzKClcbiAgdmFyIHZhbHVlcyA9IFtdLFxuICAgICAgYyA9IFtdLFxuICAgICAgaSA9IC0xO1xuICB2LnNwbGl0KF9jb2xvckV4cCkuZm9yRWFjaChmdW5jdGlvbiAodikge1xuICAgIHZhciBhID0gdi5tYXRjaChfbnVtV2l0aFVuaXRFeHApIHx8IFtdO1xuICAgIHZhbHVlcy5wdXNoLmFwcGx5KHZhbHVlcywgYSk7XG4gICAgYy5wdXNoKGkgKz0gYS5sZW5ndGggKyAxKTtcbiAgfSk7XG4gIHZhbHVlcy5jID0gYztcbiAgcmV0dXJuIHZhbHVlcztcbn0sXG4gICAgX2Zvcm1hdENvbG9ycyA9IGZ1bmN0aW9uIF9mb3JtYXRDb2xvcnMocywgdG9IU0wsIG9yZGVyTWF0Y2hEYXRhKSB7XG4gIHZhciByZXN1bHQgPSBcIlwiLFxuICAgICAgY29sb3JzID0gKHMgKyByZXN1bHQpLm1hdGNoKF9jb2xvckV4cCksXG4gICAgICB0eXBlID0gdG9IU0wgPyBcImhzbGEoXCIgOiBcInJnYmEoXCIsXG4gICAgICBpID0gMCxcbiAgICAgIGMsXG4gICAgICBzaGVsbCxcbiAgICAgIGQsXG4gICAgICBsO1xuXG4gIGlmICghY29sb3JzKSB7XG4gICAgcmV0dXJuIHM7XG4gIH1cblxuICBjb2xvcnMgPSBjb2xvcnMubWFwKGZ1bmN0aW9uIChjb2xvcikge1xuICAgIHJldHVybiAoY29sb3IgPSBzcGxpdENvbG9yKGNvbG9yLCB0b0hTTCwgMSkpICYmIHR5cGUgKyAodG9IU0wgPyBjb2xvclswXSArIFwiLFwiICsgY29sb3JbMV0gKyBcIiUsXCIgKyBjb2xvclsyXSArIFwiJSxcIiArIGNvbG9yWzNdIDogY29sb3Iuam9pbihcIixcIikpICsgXCIpXCI7XG4gIH0pO1xuXG4gIGlmIChvcmRlck1hdGNoRGF0YSkge1xuICAgIGQgPSBfY29sb3JPcmRlckRhdGEocyk7XG4gICAgYyA9IG9yZGVyTWF0Y2hEYXRhLmM7XG5cbiAgICBpZiAoYy5qb2luKHJlc3VsdCkgIT09IGQuYy5qb2luKHJlc3VsdCkpIHtcbiAgICAgIHNoZWxsID0gcy5yZXBsYWNlKF9jb2xvckV4cCwgXCIxXCIpLnNwbGl0KF9udW1XaXRoVW5pdEV4cCk7XG4gICAgICBsID0gc2hlbGwubGVuZ3RoIC0gMTtcblxuICAgICAgZm9yICg7IGkgPCBsOyBpKyspIHtcbiAgICAgICAgcmVzdWx0ICs9IHNoZWxsW2ldICsgKH5jLmluZGV4T2YoaSkgPyBjb2xvcnMuc2hpZnQoKSB8fCB0eXBlICsgXCIwLDAsMCwwKVwiIDogKGQubGVuZ3RoID8gZCA6IGNvbG9ycy5sZW5ndGggPyBjb2xvcnMgOiBvcmRlck1hdGNoRGF0YSkuc2hpZnQoKSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgaWYgKCFzaGVsbCkge1xuICAgIHNoZWxsID0gcy5zcGxpdChfY29sb3JFeHApO1xuICAgIGwgPSBzaGVsbC5sZW5ndGggLSAxO1xuXG4gICAgZm9yICg7IGkgPCBsOyBpKyspIHtcbiAgICAgIHJlc3VsdCArPSBzaGVsbFtpXSArIGNvbG9yc1tpXTtcbiAgICB9XG4gIH1cblxuICByZXR1cm4gcmVzdWx0ICsgc2hlbGxbbF07XG59LFxuICAgIF9jb2xvckV4cCA9IGZ1bmN0aW9uICgpIHtcbiAgdmFyIHMgPSBcIig/OlxcXFxiKD86KD86cmdifHJnYmF8aHNsfGhzbGEpXFxcXCguKz9cXFxcKSl8XFxcXEIjKD86WzAtOWEtZl17Myw0fSl7MSwyfVxcXFxiXCIsXG4gICAgICAvL3dlJ2xsIGR5bmFtaWNhbGx5IGJ1aWxkIHRoaXMgUmVndWxhciBFeHByZXNzaW9uIHRvIGNvbnNlcnZlIGZpbGUgc2l6ZS4gQWZ0ZXIgYnVpbGRpbmcgaXQsIGl0IHdpbGwgYmUgYWJsZSB0byBmaW5kIHJnYigpLCByZ2JhKCksICMgKGhleGFkZWNpbWFsKSwgYW5kIG5hbWVkIGNvbG9yIHZhbHVlcyBsaWtlIHJlZCwgYmx1ZSwgcHVycGxlLCBldGMuLFxuICBwO1xuXG4gIGZvciAocCBpbiBfY29sb3JMb29rdXApIHtcbiAgICBzICs9IFwifFwiICsgcCArIFwiXFxcXGJcIjtcbiAgfVxuXG4gIHJldHVybiBuZXcgUmVnRXhwKHMgKyBcIilcIiwgXCJnaVwiKTtcbn0oKSxcbiAgICBfaHNsRXhwID0gL2hzbFthXT9cXCgvLFxuICAgIF9jb2xvclN0cmluZ0ZpbHRlciA9IGZ1bmN0aW9uIF9jb2xvclN0cmluZ0ZpbHRlcihhKSB7XG4gIHZhciBjb21iaW5lZCA9IGEuam9pbihcIiBcIiksXG4gICAgICB0b0hTTDtcbiAgX2NvbG9yRXhwLmxhc3RJbmRleCA9IDA7XG5cbiAgaWYgKF9jb2xvckV4cC50ZXN0KGNvbWJpbmVkKSkge1xuICAgIHRvSFNMID0gX2hzbEV4cC50ZXN0KGNvbWJpbmVkKTtcbiAgICBhWzFdID0gX2Zvcm1hdENvbG9ycyhhWzFdLCB0b0hTTCk7XG4gICAgYVswXSA9IF9mb3JtYXRDb2xvcnMoYVswXSwgdG9IU0wsIF9jb2xvck9yZGVyRGF0YShhWzFdKSk7IC8vIG1ha2Ugc3VyZSB0aGUgb3JkZXIgb2YgbnVtYmVycy9jb2xvcnMgbWF0Y2ggd2l0aCB0aGUgRU5EIHZhbHVlLlxuXG4gICAgcmV0dXJuIHRydWU7XG4gIH1cbn0sXG5cbi8qXG4gKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICogVElDS0VSXG4gKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICovXG5fdGlja2VyQWN0aXZlLFxuICAgIF90aWNrZXIgPSBmdW5jdGlvbiAoKSB7XG4gIHZhciBfZ2V0VGltZSA9IERhdGUubm93LFxuICAgICAgX2xhZ1RocmVzaG9sZCA9IDUwMCxcbiAgICAgIF9hZGp1c3RlZExhZyA9IDMzLFxuICAgICAgX3N0YXJ0VGltZSA9IF9nZXRUaW1lKCksXG4gICAgICBfbGFzdFVwZGF0ZSA9IF9zdGFydFRpbWUsXG4gICAgICBfZ2FwID0gMTAwMCAvIDI0MCxcbiAgICAgIF9uZXh0VGltZSA9IF9nYXAsXG4gICAgICBfbGlzdGVuZXJzID0gW10sXG4gICAgICBfaWQsXG4gICAgICBfcmVxLFxuICAgICAgX3JhZixcbiAgICAgIF9zZWxmLFxuICAgICAgX2RlbHRhLFxuICAgICAgX2ksXG4gICAgICBfdGljayA9IGZ1bmN0aW9uIF90aWNrKHYpIHtcbiAgICB2YXIgZWxhcHNlZCA9IF9nZXRUaW1lKCkgLSBfbGFzdFVwZGF0ZSxcbiAgICAgICAgbWFudWFsID0gdiA9PT0gdHJ1ZSxcbiAgICAgICAgb3ZlcmxhcCxcbiAgICAgICAgZGlzcGF0Y2gsXG4gICAgICAgIHRpbWUsXG4gICAgICAgIGZyYW1lO1xuXG4gICAgKGVsYXBzZWQgPiBfbGFnVGhyZXNob2xkIHx8IGVsYXBzZWQgPCAwKSAmJiAoX3N0YXJ0VGltZSArPSBlbGFwc2VkIC0gX2FkanVzdGVkTGFnKTtcbiAgICBfbGFzdFVwZGF0ZSArPSBlbGFwc2VkO1xuICAgIHRpbWUgPSBfbGFzdFVwZGF0ZSAtIF9zdGFydFRpbWU7XG4gICAgb3ZlcmxhcCA9IHRpbWUgLSBfbmV4dFRpbWU7XG5cbiAgICBpZiAob3ZlcmxhcCA+IDAgfHwgbWFudWFsKSB7XG4gICAgICBmcmFtZSA9ICsrX3NlbGYuZnJhbWU7XG4gICAgICBfZGVsdGEgPSB0aW1lIC0gX3NlbGYudGltZSAqIDEwMDA7XG4gICAgICBfc2VsZi50aW1lID0gdGltZSA9IHRpbWUgLyAxMDAwO1xuICAgICAgX25leHRUaW1lICs9IG92ZXJsYXAgKyAob3ZlcmxhcCA+PSBfZ2FwID8gMCA6IF9nYXAgLSBvdmVybGFwKTtcbiAgICAgIGRpc3BhdGNoID0gMTtcbiAgICB9XG5cbiAgICBtYW51YWwgfHwgKF9pZCA9IF9yZXEoX3RpY2spKTsgLy9tYWtlIHN1cmUgdGhlIHJlcXVlc3QgaXMgbWFkZSBiZWZvcmUgd2UgZGlzcGF0Y2ggdGhlIFwidGlja1wiIGV2ZW50IHNvIHRoYXQgdGltaW5nIGlzIG1haW50YWluZWQuIE90aGVyd2lzZSwgaWYgcHJvY2Vzc2luZyB0aGUgXCJ0aWNrXCIgcmVxdWlyZXMgYSBidW5jaCBvZiB0aW1lIChsaWtlIDE1bXMpIGFuZCB3ZSdyZSB1c2luZyBhIHNldFRpbWVvdXQoKSB0aGF0J3MgYmFzZWQgb24gMTYuN21zLCBpdCdkIHRlY2huaWNhbGx5IHRha2UgMzEuN21zIGJldHdlZW4gZnJhbWVzIG90aGVyd2lzZS5cblxuICAgIGlmIChkaXNwYXRjaCkge1xuICAgICAgZm9yIChfaSA9IDA7IF9pIDwgX2xpc3RlbmVycy5sZW5ndGg7IF9pKyspIHtcbiAgICAgICAgLy8gdXNlIF9pIGFuZCBjaGVjayBfbGlzdGVuZXJzLmxlbmd0aCBpbnN0ZWFkIG9mIGEgdmFyaWFibGUgYmVjYXVzZSBhIGxpc3RlbmVyIGNvdWxkIGdldCByZW1vdmVkIGR1cmluZyB0aGUgbG9vcCwgYW5kIGlmIHRoYXQgaGFwcGVucyB0byBhbiBlbGVtZW50IGxlc3MgdGhhbiB0aGUgY3VycmVudCBpbmRleCwgaXQnZCB0aHJvdyB0aGluZ3Mgb2ZmIGluIHRoZSBsb29wLlxuICAgICAgICBfbGlzdGVuZXJzW19pXSh0aW1lLCBfZGVsdGEsIGZyYW1lLCB2KTtcbiAgICAgIH1cbiAgICB9XG4gIH07XG5cbiAgX3NlbGYgPSB7XG4gICAgdGltZTogMCxcbiAgICBmcmFtZTogMCxcbiAgICB0aWNrOiBmdW5jdGlvbiB0aWNrKCkge1xuICAgICAgX3RpY2sodHJ1ZSk7XG4gICAgfSxcbiAgICBkZWx0YVJhdGlvOiBmdW5jdGlvbiBkZWx0YVJhdGlvKGZwcykge1xuICAgICAgcmV0dXJuIF9kZWx0YSAvICgxMDAwIC8gKGZwcyB8fCA2MCkpO1xuICAgIH0sXG4gICAgd2FrZTogZnVuY3Rpb24gd2FrZSgpIHtcbiAgICAgIGlmIChfY29yZVJlYWR5KSB7XG4gICAgICAgIGlmICghX2NvcmVJbml0dGVkICYmIF93aW5kb3dFeGlzdHMoKSkge1xuICAgICAgICAgIF93aW4gPSBfY29yZUluaXR0ZWQgPSB3aW5kb3c7XG4gICAgICAgICAgX2RvYyA9IF93aW4uZG9jdW1lbnQgfHwge307XG4gICAgICAgICAgX2dsb2JhbHMuZ3NhcCA9IGdzYXA7XG4gICAgICAgICAgKF93aW4uZ3NhcFZlcnNpb25zIHx8IChfd2luLmdzYXBWZXJzaW9ucyA9IFtdKSkucHVzaChnc2FwLnZlcnNpb24pO1xuXG4gICAgICAgICAgX2luc3RhbGwoX2luc3RhbGxTY29wZSB8fCBfd2luLkdyZWVuU29ja0dsb2JhbHMgfHwgIV93aW4uZ3NhcCAmJiBfd2luIHx8IHt9KTtcblxuICAgICAgICAgIF9yZWdpc3RlclBsdWdpblF1ZXVlLmZvckVhY2goX2NyZWF0ZVBsdWdpbik7XG4gICAgICAgIH1cblxuICAgICAgICBfcmFmID0gdHlwZW9mIHJlcXVlc3RBbmltYXRpb25GcmFtZSAhPT0gXCJ1bmRlZmluZWRcIiAmJiByZXF1ZXN0QW5pbWF0aW9uRnJhbWU7XG4gICAgICAgIF9pZCAmJiBfc2VsZi5zbGVlcCgpO1xuXG4gICAgICAgIF9yZXEgPSBfcmFmIHx8IGZ1bmN0aW9uIChmKSB7XG4gICAgICAgICAgcmV0dXJuIHNldFRpbWVvdXQoZiwgX25leHRUaW1lIC0gX3NlbGYudGltZSAqIDEwMDAgKyAxIHwgMCk7XG4gICAgICAgIH07XG5cbiAgICAgICAgX3RpY2tlckFjdGl2ZSA9IDE7XG5cbiAgICAgICAgX3RpY2soMik7XG4gICAgICB9XG4gICAgfSxcbiAgICBzbGVlcDogZnVuY3Rpb24gc2xlZXAoKSB7XG4gICAgICAoX3JhZiA/IGNhbmNlbEFuaW1hdGlvbkZyYW1lIDogY2xlYXJUaW1lb3V0KShfaWQpO1xuICAgICAgX3RpY2tlckFjdGl2ZSA9IDA7XG4gICAgICBfcmVxID0gX2VtcHR5RnVuYztcbiAgICB9LFxuICAgIGxhZ1Ntb290aGluZzogZnVuY3Rpb24gbGFnU21vb3RoaW5nKHRocmVzaG9sZCwgYWRqdXN0ZWRMYWcpIHtcbiAgICAgIF9sYWdUaHJlc2hvbGQgPSB0aHJlc2hvbGQgfHwgSW5maW5pdHk7IC8vIHplcm8gc2hvdWxkIGJlIGludGVycHJldGVkIGFzIGJhc2ljYWxseSB1bmxpbWl0ZWRcblxuICAgICAgX2FkanVzdGVkTGFnID0gTWF0aC5taW4oYWRqdXN0ZWRMYWcgfHwgMzMsIF9sYWdUaHJlc2hvbGQpO1xuICAgIH0sXG4gICAgZnBzOiBmdW5jdGlvbiBmcHMoX2Zwcykge1xuICAgICAgX2dhcCA9IDEwMDAgLyAoX2ZwcyB8fCAyNDApO1xuICAgICAgX25leHRUaW1lID0gX3NlbGYudGltZSAqIDEwMDAgKyBfZ2FwO1xuICAgIH0sXG4gICAgYWRkOiBmdW5jdGlvbiBhZGQoY2FsbGJhY2ssIG9uY2UsIHByaW9yaXRpemUpIHtcbiAgICAgIHZhciBmdW5jID0gb25jZSA/IGZ1bmN0aW9uICh0LCBkLCBmLCB2KSB7XG4gICAgICAgIGNhbGxiYWNrKHQsIGQsIGYsIHYpO1xuXG4gICAgICAgIF9zZWxmLnJlbW92ZShmdW5jKTtcbiAgICAgIH0gOiBjYWxsYmFjaztcblxuICAgICAgX3NlbGYucmVtb3ZlKGNhbGxiYWNrKTtcblxuICAgICAgX2xpc3RlbmVyc1twcmlvcml0aXplID8gXCJ1bnNoaWZ0XCIgOiBcInB1c2hcIl0oZnVuYyk7XG5cbiAgICAgIF93YWtlKCk7XG5cbiAgICAgIHJldHVybiBmdW5jO1xuICAgIH0sXG4gICAgcmVtb3ZlOiBmdW5jdGlvbiByZW1vdmUoY2FsbGJhY2ssIGkpIHtcbiAgICAgIH4oaSA9IF9saXN0ZW5lcnMuaW5kZXhPZihjYWxsYmFjaykpICYmIF9saXN0ZW5lcnMuc3BsaWNlKGksIDEpICYmIF9pID49IGkgJiYgX2ktLTtcbiAgICB9LFxuICAgIF9saXN0ZW5lcnM6IF9saXN0ZW5lcnNcbiAgfTtcbiAgcmV0dXJuIF9zZWxmO1xufSgpLFxuICAgIF93YWtlID0gZnVuY3Rpb24gX3dha2UoKSB7XG4gIHJldHVybiAhX3RpY2tlckFjdGl2ZSAmJiBfdGlja2VyLndha2UoKTtcbn0sXG4gICAgLy9hbHNvIGVuc3VyZXMgdGhlIGNvcmUgY2xhc3NlcyBhcmUgaW5pdGlhbGl6ZWQuXG5cbi8qXG4qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiogRUFTSU5HXG4qIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiovXG5fZWFzZU1hcCA9IHt9LFxuICAgIF9jdXN0b21FYXNlRXhwID0gL15bXFxkLlxcLU1dW1xcZC5cXC0sXFxzXS8sXG4gICAgX3F1b3Rlc0V4cCA9IC9bXCInXS9nLFxuICAgIF9wYXJzZU9iamVjdEluU3RyaW5nID0gZnVuY3Rpb24gX3BhcnNlT2JqZWN0SW5TdHJpbmcodmFsdWUpIHtcbiAgLy90YWtlcyBhIHN0cmluZyBsaWtlIFwie3dpZ2dsZXM6MTAsIHR5cGU6YW50aWNpcGF0ZX0pXCIgYW5kIHR1cm5zIGl0IGludG8gYSByZWFsIG9iamVjdC4gTm90aWNlIGl0IGVuZHMgaW4gXCIpXCIgYW5kIGluY2x1ZGVzIHRoZSB7fSB3cmFwcGVycy4gVGhpcyBpcyBiZWNhdXNlIHdlIG9ubHkgdXNlIHRoaXMgZnVuY3Rpb24gZm9yIHBhcnNpbmcgZWFzZSBjb25maWdzIGFuZCBwcmlvcml0aXplZCBvcHRpbWl6YXRpb24gcmF0aGVyIHRoYW4gcmV1c2FiaWxpdHkuXG4gIHZhciBvYmogPSB7fSxcbiAgICAgIHNwbGl0ID0gdmFsdWUuc3Vic3RyKDEsIHZhbHVlLmxlbmd0aCAtIDMpLnNwbGl0KFwiOlwiKSxcbiAgICAgIGtleSA9IHNwbGl0WzBdLFxuICAgICAgaSA9IDEsXG4gICAgICBsID0gc3BsaXQubGVuZ3RoLFxuICAgICAgaW5kZXgsXG4gICAgICB2YWwsXG4gICAgICBwYXJzZWRWYWw7XG5cbiAgZm9yICg7IGkgPCBsOyBpKyspIHtcbiAgICB2YWwgPSBzcGxpdFtpXTtcbiAgICBpbmRleCA9IGkgIT09IGwgLSAxID8gdmFsLmxhc3RJbmRleE9mKFwiLFwiKSA6IHZhbC5sZW5ndGg7XG4gICAgcGFyc2VkVmFsID0gdmFsLnN1YnN0cigwLCBpbmRleCk7XG4gICAgb2JqW2tleV0gPSBpc05hTihwYXJzZWRWYWwpID8gcGFyc2VkVmFsLnJlcGxhY2UoX3F1b3Rlc0V4cCwgXCJcIikudHJpbSgpIDogK3BhcnNlZFZhbDtcbiAgICBrZXkgPSB2YWwuc3Vic3RyKGluZGV4ICsgMSkudHJpbSgpO1xuICB9XG5cbiAgcmV0dXJuIG9iajtcbn0sXG4gICAgX3ZhbHVlSW5QYXJlbnRoZXNlcyA9IGZ1bmN0aW9uIF92YWx1ZUluUGFyZW50aGVzZXModmFsdWUpIHtcbiAgdmFyIG9wZW4gPSB2YWx1ZS5pbmRleE9mKFwiKFwiKSArIDEsXG4gICAgICBjbG9zZSA9IHZhbHVlLmluZGV4T2YoXCIpXCIpLFxuICAgICAgbmVzdGVkID0gdmFsdWUuaW5kZXhPZihcIihcIiwgb3Blbik7XG4gIHJldHVybiB2YWx1ZS5zdWJzdHJpbmcob3Blbiwgfm5lc3RlZCAmJiBuZXN0ZWQgPCBjbG9zZSA/IHZhbHVlLmluZGV4T2YoXCIpXCIsIGNsb3NlICsgMSkgOiBjbG9zZSk7XG59LFxuICAgIF9jb25maWdFYXNlRnJvbVN0cmluZyA9IGZ1bmN0aW9uIF9jb25maWdFYXNlRnJvbVN0cmluZyhuYW1lKSB7XG4gIC8vbmFtZSBjYW4gYmUgYSBzdHJpbmcgbGlrZSBcImVsYXN0aWMub3V0KDEsMC41KVwiLCBhbmQgcGFzcyBpbiBfZWFzZU1hcCBhcyBvYmogYW5kIGl0J2xsIHBhcnNlIGl0IG91dCBhbmQgY2FsbCB0aGUgYWN0dWFsIGZ1bmN0aW9uIGxpa2UgX2Vhc2VNYXAuRWxhc3RpYy5lYXNlT3V0LmNvbmZpZygxLDAuNSkuIEl0IHdpbGwgYWxzbyBwYXJzZSBjdXN0b20gZWFzZSBzdHJpbmdzIGFzIGxvbmcgYXMgQ3VzdG9tRWFzZSBpcyBsb2FkZWQgYW5kIHJlZ2lzdGVyZWQgKGludGVybmFsbHkgYXMgX2Vhc2VNYXAuX0NFKS5cbiAgdmFyIHNwbGl0ID0gKG5hbWUgKyBcIlwiKS5zcGxpdChcIihcIiksXG4gICAgICBlYXNlID0gX2Vhc2VNYXBbc3BsaXRbMF1dO1xuICByZXR1cm4gZWFzZSAmJiBzcGxpdC5sZW5ndGggPiAxICYmIGVhc2UuY29uZmlnID8gZWFzZS5jb25maWcuYXBwbHkobnVsbCwgfm5hbWUuaW5kZXhPZihcIntcIikgPyBbX3BhcnNlT2JqZWN0SW5TdHJpbmcoc3BsaXRbMV0pXSA6IF92YWx1ZUluUGFyZW50aGVzZXMobmFtZSkuc3BsaXQoXCIsXCIpLm1hcChfbnVtZXJpY0lmUG9zc2libGUpKSA6IF9lYXNlTWFwLl9DRSAmJiBfY3VzdG9tRWFzZUV4cC50ZXN0KG5hbWUpID8gX2Vhc2VNYXAuX0NFKFwiXCIsIG5hbWUpIDogZWFzZTtcbn0sXG4gICAgX2ludmVydEVhc2UgPSBmdW5jdGlvbiBfaW52ZXJ0RWFzZShlYXNlKSB7XG4gIHJldHVybiBmdW5jdGlvbiAocCkge1xuICAgIHJldHVybiAxIC0gZWFzZSgxIC0gcCk7XG4gIH07XG59LFxuICAgIF9wYXJzZUVhc2UgPSBmdW5jdGlvbiBfcGFyc2VFYXNlKGVhc2UsIGRlZmF1bHRFYXNlKSB7XG4gIHJldHVybiAhZWFzZSA/IGRlZmF1bHRFYXNlIDogKF9pc0Z1bmN0aW9uKGVhc2UpID8gZWFzZSA6IF9lYXNlTWFwW2Vhc2VdIHx8IF9jb25maWdFYXNlRnJvbVN0cmluZyhlYXNlKSkgfHwgZGVmYXVsdEVhc2U7XG59LFxuICAgIF9pbnNlcnRFYXNlID0gZnVuY3Rpb24gX2luc2VydEVhc2UobmFtZXMsIGVhc2VJbiwgZWFzZU91dCwgZWFzZUluT3V0KSB7XG4gIGlmIChlYXNlT3V0ID09PSB2b2lkIDApIHtcbiAgICBlYXNlT3V0ID0gZnVuY3Rpb24gZWFzZU91dChwKSB7XG4gICAgICByZXR1cm4gMSAtIGVhc2VJbigxIC0gcCk7XG4gICAgfTtcbiAgfVxuXG4gIGlmIChlYXNlSW5PdXQgPT09IHZvaWQgMCkge1xuICAgIGVhc2VJbk91dCA9IGZ1bmN0aW9uIGVhc2VJbk91dChwKSB7XG4gICAgICByZXR1cm4gcCA8IC41ID8gZWFzZUluKHAgKiAyKSAvIDIgOiAxIC0gZWFzZUluKCgxIC0gcCkgKiAyKSAvIDI7XG4gICAgfTtcbiAgfVxuXG4gIHZhciBlYXNlID0ge1xuICAgIGVhc2VJbjogZWFzZUluLFxuICAgIGVhc2VPdXQ6IGVhc2VPdXQsXG4gICAgZWFzZUluT3V0OiBlYXNlSW5PdXRcbiAgfSxcbiAgICAgIGxvd2VyY2FzZU5hbWU7XG5cbiAgX2ZvckVhY2hOYW1lKG5hbWVzLCBmdW5jdGlvbiAobmFtZSkge1xuICAgIF9lYXNlTWFwW25hbWVdID0gX2dsb2JhbHNbbmFtZV0gPSBlYXNlO1xuICAgIF9lYXNlTWFwW2xvd2VyY2FzZU5hbWUgPSBuYW1lLnRvTG93ZXJDYXNlKCldID0gZWFzZU91dDtcblxuICAgIGZvciAodmFyIHAgaW4gZWFzZSkge1xuICAgICAgX2Vhc2VNYXBbbG93ZXJjYXNlTmFtZSArIChwID09PSBcImVhc2VJblwiID8gXCIuaW5cIiA6IHAgPT09IFwiZWFzZU91dFwiID8gXCIub3V0XCIgOiBcIi5pbk91dFwiKV0gPSBfZWFzZU1hcFtuYW1lICsgXCIuXCIgKyBwXSA9IGVhc2VbcF07XG4gICAgfVxuICB9KTtcblxuICByZXR1cm4gZWFzZTtcbn0sXG4gICAgX2Vhc2VJbk91dEZyb21PdXQgPSBmdW5jdGlvbiBfZWFzZUluT3V0RnJvbU91dChlYXNlT3V0KSB7XG4gIHJldHVybiBmdW5jdGlvbiAocCkge1xuICAgIHJldHVybiBwIDwgLjUgPyAoMSAtIGVhc2VPdXQoMSAtIHAgKiAyKSkgLyAyIDogLjUgKyBlYXNlT3V0KChwIC0gLjUpICogMikgLyAyO1xuICB9O1xufSxcbiAgICBfY29uZmlnRWxhc3RpYyA9IGZ1bmN0aW9uIF9jb25maWdFbGFzdGljKHR5cGUsIGFtcGxpdHVkZSwgcGVyaW9kKSB7XG4gIHZhciBwMSA9IGFtcGxpdHVkZSA+PSAxID8gYW1wbGl0dWRlIDogMSxcbiAgICAgIC8vbm90ZTogaWYgYW1wbGl0dWRlIGlzIDwgMSwgd2Ugc2ltcGx5IGFkanVzdCB0aGUgcGVyaW9kIGZvciBhIG1vcmUgbmF0dXJhbCBmZWVsLiBPdGhlcndpc2UgdGhlIG1hdGggZG9lc24ndCB3b3JrIHJpZ2h0IGFuZCB0aGUgY3VydmUgc3RhcnRzIGF0IDEuXG4gIHAyID0gKHBlcmlvZCB8fCAodHlwZSA/IC4zIDogLjQ1KSkgLyAoYW1wbGl0dWRlIDwgMSA/IGFtcGxpdHVkZSA6IDEpLFxuICAgICAgcDMgPSBwMiAvIF8yUEkgKiAoTWF0aC5hc2luKDEgLyBwMSkgfHwgMCksXG4gICAgICBlYXNlT3V0ID0gZnVuY3Rpb24gZWFzZU91dChwKSB7XG4gICAgcmV0dXJuIHAgPT09IDEgPyAxIDogcDEgKiBNYXRoLnBvdygyLCAtMTAgKiBwKSAqIF9zaW4oKHAgLSBwMykgKiBwMikgKyAxO1xuICB9LFxuICAgICAgZWFzZSA9IHR5cGUgPT09IFwib3V0XCIgPyBlYXNlT3V0IDogdHlwZSA9PT0gXCJpblwiID8gZnVuY3Rpb24gKHApIHtcbiAgICByZXR1cm4gMSAtIGVhc2VPdXQoMSAtIHApO1xuICB9IDogX2Vhc2VJbk91dEZyb21PdXQoZWFzZU91dCk7XG5cbiAgcDIgPSBfMlBJIC8gcDI7IC8vcHJlY2FsY3VsYXRlIHRvIG9wdGltaXplXG5cbiAgZWFzZS5jb25maWcgPSBmdW5jdGlvbiAoYW1wbGl0dWRlLCBwZXJpb2QpIHtcbiAgICByZXR1cm4gX2NvbmZpZ0VsYXN0aWModHlwZSwgYW1wbGl0dWRlLCBwZXJpb2QpO1xuICB9O1xuXG4gIHJldHVybiBlYXNlO1xufSxcbiAgICBfY29uZmlnQmFjayA9IGZ1bmN0aW9uIF9jb25maWdCYWNrKHR5cGUsIG92ZXJzaG9vdCkge1xuICBpZiAob3ZlcnNob290ID09PSB2b2lkIDApIHtcbiAgICBvdmVyc2hvb3QgPSAxLjcwMTU4O1xuICB9XG5cbiAgdmFyIGVhc2VPdXQgPSBmdW5jdGlvbiBlYXNlT3V0KHApIHtcbiAgICByZXR1cm4gcCA/IC0tcCAqIHAgKiAoKG92ZXJzaG9vdCArIDEpICogcCArIG92ZXJzaG9vdCkgKyAxIDogMDtcbiAgfSxcbiAgICAgIGVhc2UgPSB0eXBlID09PSBcIm91dFwiID8gZWFzZU91dCA6IHR5cGUgPT09IFwiaW5cIiA/IGZ1bmN0aW9uIChwKSB7XG4gICAgcmV0dXJuIDEgLSBlYXNlT3V0KDEgLSBwKTtcbiAgfSA6IF9lYXNlSW5PdXRGcm9tT3V0KGVhc2VPdXQpO1xuXG4gIGVhc2UuY29uZmlnID0gZnVuY3Rpb24gKG92ZXJzaG9vdCkge1xuICAgIHJldHVybiBfY29uZmlnQmFjayh0eXBlLCBvdmVyc2hvb3QpO1xuICB9O1xuXG4gIHJldHVybiBlYXNlO1xufTsgLy8gYSBjaGVhcGVyIChrYiBhbmQgY3B1KSBidXQgbW9yZSBtaWxkIHdheSB0byBnZXQgYSBwYXJhbWV0ZXJpemVkIHdlaWdodGVkIGVhc2UgYnkgZmVlZGluZyBpbiBhIHZhbHVlIGJldHdlZW4gLTEgKGVhc2VJbikgYW5kIDEgKGVhc2VPdXQpIHdoZXJlIDAgaXMgbGluZWFyLlxuLy8gX3dlaWdodGVkRWFzZSA9IHJhdGlvID0+IHtcbi8vIFx0bGV0IHkgPSAwLjUgKyByYXRpbyAvIDI7XG4vLyBcdHJldHVybiBwID0+ICgyICogKDEgLSBwKSAqIHAgKiB5ICsgcCAqIHApO1xuLy8gfSxcbi8vIGEgc3Ryb25nZXIgKGJ1dCBtb3JlIGV4cGVuc2l2ZSBrYi9jcHUpIHBhcmFtZXRlcml6ZWQgd2VpZ2h0ZWQgZWFzZSB0aGF0IGxldHMgeW91IGZlZWQgaW4gYSB2YWx1ZSBiZXR3ZWVuIC0xIChlYXNlSW4pIGFuZCAxIChlYXNlT3V0KSB3aGVyZSAwIGlzIGxpbmVhci5cbi8vIF93ZWlnaHRlZEVhc2VTdHJvbmcgPSByYXRpbyA9PiB7XG4vLyBcdHJhdGlvID0gLjUgKyByYXRpbyAvIDI7XG4vLyBcdGxldCBvID0gMSAvIDMgKiAocmF0aW8gPCAuNSA/IHJhdGlvIDogMSAtIHJhdGlvKSxcbi8vIFx0XHRiID0gcmF0aW8gLSBvLFxuLy8gXHRcdGMgPSByYXRpbyArIG87XG4vLyBcdHJldHVybiBwID0+IHAgPT09IDEgPyBwIDogMyAqIGIgKiAoMSAtIHApICogKDEgLSBwKSAqIHAgKyAzICogYyAqICgxIC0gcCkgKiBwICogcCArIHAgKiBwICogcDtcbi8vIH07XG5cblxuX2ZvckVhY2hOYW1lKFwiTGluZWFyLFF1YWQsQ3ViaWMsUXVhcnQsUXVpbnQsU3Ryb25nXCIsIGZ1bmN0aW9uIChuYW1lLCBpKSB7XG4gIHZhciBwb3dlciA9IGkgPCA1ID8gaSArIDEgOiBpO1xuXG4gIF9pbnNlcnRFYXNlKG5hbWUgKyBcIixQb3dlclwiICsgKHBvd2VyIC0gMSksIGkgPyBmdW5jdGlvbiAocCkge1xuICAgIHJldHVybiBNYXRoLnBvdyhwLCBwb3dlcik7XG4gIH0gOiBmdW5jdGlvbiAocCkge1xuICAgIHJldHVybiBwO1xuICB9LCBmdW5jdGlvbiAocCkge1xuICAgIHJldHVybiAxIC0gTWF0aC5wb3coMSAtIHAsIHBvd2VyKTtcbiAgfSwgZnVuY3Rpb24gKHApIHtcbiAgICByZXR1cm4gcCA8IC41ID8gTWF0aC5wb3cocCAqIDIsIHBvd2VyKSAvIDIgOiAxIC0gTWF0aC5wb3coKDEgLSBwKSAqIDIsIHBvd2VyKSAvIDI7XG4gIH0pO1xufSk7XG5cbl9lYXNlTWFwLkxpbmVhci5lYXNlTm9uZSA9IF9lYXNlTWFwLm5vbmUgPSBfZWFzZU1hcC5MaW5lYXIuZWFzZUluO1xuXG5faW5zZXJ0RWFzZShcIkVsYXN0aWNcIiwgX2NvbmZpZ0VsYXN0aWMoXCJpblwiKSwgX2NvbmZpZ0VsYXN0aWMoXCJvdXRcIiksIF9jb25maWdFbGFzdGljKCkpO1xuXG4oZnVuY3Rpb24gKG4sIGMpIHtcbiAgdmFyIG4xID0gMSAvIGMsXG4gICAgICBuMiA9IDIgKiBuMSxcbiAgICAgIG4zID0gMi41ICogbjEsXG4gICAgICBlYXNlT3V0ID0gZnVuY3Rpb24gZWFzZU91dChwKSB7XG4gICAgcmV0dXJuIHAgPCBuMSA/IG4gKiBwICogcCA6IHAgPCBuMiA/IG4gKiBNYXRoLnBvdyhwIC0gMS41IC8gYywgMikgKyAuNzUgOiBwIDwgbjMgPyBuICogKHAgLT0gMi4yNSAvIGMpICogcCArIC45Mzc1IDogbiAqIE1hdGgucG93KHAgLSAyLjYyNSAvIGMsIDIpICsgLjk4NDM3NTtcbiAgfTtcblxuICBfaW5zZXJ0RWFzZShcIkJvdW5jZVwiLCBmdW5jdGlvbiAocCkge1xuICAgIHJldHVybiAxIC0gZWFzZU91dCgxIC0gcCk7XG4gIH0sIGVhc2VPdXQpO1xufSkoNy41NjI1LCAyLjc1KTtcblxuX2luc2VydEVhc2UoXCJFeHBvXCIsIGZ1bmN0aW9uIChwKSB7XG4gIHJldHVybiBNYXRoLnBvdygyLCAxMCAqIChwIC0gMSkpICogcCArIHAgKiBwICogcCAqIHAgKiBwICogcCAqICgxIC0gcCk7XG59KTsgLy8gcHJldmlvdXNseSAyICoqICgxMCAqIChwIC0gMSkpIGJ1dCB0aGF0IGRvZXNuJ3QgZW5kIHVwIHdpdGggdGhlIHZhbHVlIHF1aXRlIGF0IHRoZSByaWdodCBzcG90IHNvIHdlIGRvIGEgYmxlbmRlZCBlYXNlIHRvIGVuc3VyZSBpdCBsYW5kcyB3aGVyZSBpdCBzaG91bGQgcGVyZmVjdGx5LlxuXG5cbl9pbnNlcnRFYXNlKFwiQ2lyY1wiLCBmdW5jdGlvbiAocCkge1xuICByZXR1cm4gLShfc3FydCgxIC0gcCAqIHApIC0gMSk7XG59KTtcblxuX2luc2VydEVhc2UoXCJTaW5lXCIsIGZ1bmN0aW9uIChwKSB7XG4gIHJldHVybiBwID09PSAxID8gMSA6IC1fY29zKHAgKiBfSEFMRl9QSSkgKyAxO1xufSk7XG5cbl9pbnNlcnRFYXNlKFwiQmFja1wiLCBfY29uZmlnQmFjayhcImluXCIpLCBfY29uZmlnQmFjayhcIm91dFwiKSwgX2NvbmZpZ0JhY2soKSk7XG5cbl9lYXNlTWFwLlN0ZXBwZWRFYXNlID0gX2Vhc2VNYXAuc3RlcHMgPSBfZ2xvYmFscy5TdGVwcGVkRWFzZSA9IHtcbiAgY29uZmlnOiBmdW5jdGlvbiBjb25maWcoc3RlcHMsIGltbWVkaWF0ZVN0YXJ0KSB7XG4gICAgaWYgKHN0ZXBzID09PSB2b2lkIDApIHtcbiAgICAgIHN0ZXBzID0gMTtcbiAgICB9XG5cbiAgICB2YXIgcDEgPSAxIC8gc3RlcHMsXG4gICAgICAgIHAyID0gc3RlcHMgKyAoaW1tZWRpYXRlU3RhcnQgPyAwIDogMSksXG4gICAgICAgIHAzID0gaW1tZWRpYXRlU3RhcnQgPyAxIDogMCxcbiAgICAgICAgbWF4ID0gMSAtIF90aW55TnVtO1xuICAgIHJldHVybiBmdW5jdGlvbiAocCkge1xuICAgICAgcmV0dXJuICgocDIgKiBfY2xhbXAoMCwgbWF4LCBwKSB8IDApICsgcDMpICogcDE7XG4gICAgfTtcbiAgfVxufTtcbl9kZWZhdWx0cy5lYXNlID0gX2Vhc2VNYXBbXCJxdWFkLm91dFwiXTtcblxuX2ZvckVhY2hOYW1lKFwib25Db21wbGV0ZSxvblVwZGF0ZSxvblN0YXJ0LG9uUmVwZWF0LG9uUmV2ZXJzZUNvbXBsZXRlLG9uSW50ZXJydXB0XCIsIGZ1bmN0aW9uIChuYW1lKSB7XG4gIHJldHVybiBfY2FsbGJhY2tOYW1lcyArPSBuYW1lICsgXCIsXCIgKyBuYW1lICsgXCJQYXJhbXMsXCI7XG59KTtcbi8qXG4gKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICogQ0FDSEVcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKi9cblxuXG5leHBvcnQgdmFyIEdTQ2FjaGUgPSBmdW5jdGlvbiBHU0NhY2hlKHRhcmdldCwgaGFybmVzcykge1xuICB0aGlzLmlkID0gX2dzSUQrKztcbiAgdGFyZ2V0Ll9nc2FwID0gdGhpcztcbiAgdGhpcy50YXJnZXQgPSB0YXJnZXQ7XG4gIHRoaXMuaGFybmVzcyA9IGhhcm5lc3M7XG4gIHRoaXMuZ2V0ID0gaGFybmVzcyA/IGhhcm5lc3MuZ2V0IDogX2dldFByb3BlcnR5O1xuICB0aGlzLnNldCA9IGhhcm5lc3MgPyBoYXJuZXNzLmdldFNldHRlciA6IF9nZXRTZXR0ZXI7XG59O1xuLypcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKiBBTklNQVRJT05cbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKi9cblxuZXhwb3J0IHZhciBBbmltYXRpb24gPSAvKiNfX1BVUkVfXyovZnVuY3Rpb24gKCkge1xuICBmdW5jdGlvbiBBbmltYXRpb24odmFycykge1xuICAgIHRoaXMudmFycyA9IHZhcnM7XG4gICAgdGhpcy5fZGVsYXkgPSArdmFycy5kZWxheSB8fCAwO1xuXG4gICAgaWYgKHRoaXMuX3JlcGVhdCA9IHZhcnMucmVwZWF0ID09PSBJbmZpbml0eSA/IC0yIDogdmFycy5yZXBlYXQgfHwgMCkge1xuICAgICAgLy8gVE9ETzogcmVwZWF0OiBJbmZpbml0eSBvbiBhIHRpbWVsaW5lJ3MgY2hpbGRyZW4gbXVzdCBmbGFnIHRoYXQgdGltZWxpbmUgaW50ZXJuYWxseSBhbmQgYWZmZWN0IGl0cyB0b3RhbER1cmF0aW9uLCBvdGhlcndpc2UgaXQnbGwgc3RvcCBpbiB0aGUgbmVnYXRpdmUgZGlyZWN0aW9uIHdoZW4gcmVhY2hpbmcgdGhlIHN0YXJ0LlxuICAgICAgdGhpcy5fckRlbGF5ID0gdmFycy5yZXBlYXREZWxheSB8fCAwO1xuICAgICAgdGhpcy5feW95byA9ICEhdmFycy55b3lvIHx8ICEhdmFycy55b3lvRWFzZTtcbiAgICB9XG5cbiAgICB0aGlzLl90cyA9IDE7XG5cbiAgICBfc2V0RHVyYXRpb24odGhpcywgK3ZhcnMuZHVyYXRpb24sIDEsIDEpO1xuXG4gICAgdGhpcy5kYXRhID0gdmFycy5kYXRhO1xuXG4gICAgaWYgKF9jb250ZXh0KSB7XG4gICAgICB0aGlzLl9jdHggPSBfY29udGV4dDtcblxuICAgICAgX2NvbnRleHQuZGF0YS5wdXNoKHRoaXMpO1xuICAgIH1cblxuICAgIF90aWNrZXJBY3RpdmUgfHwgX3RpY2tlci53YWtlKCk7XG4gIH1cblxuICB2YXIgX3Byb3RvID0gQW5pbWF0aW9uLnByb3RvdHlwZTtcblxuICBfcHJvdG8uZGVsYXkgPSBmdW5jdGlvbiBkZWxheSh2YWx1ZSkge1xuICAgIGlmICh2YWx1ZSB8fCB2YWx1ZSA9PT0gMCkge1xuICAgICAgdGhpcy5wYXJlbnQgJiYgdGhpcy5wYXJlbnQuc21vb3RoQ2hpbGRUaW1pbmcgJiYgdGhpcy5zdGFydFRpbWUodGhpcy5fc3RhcnQgKyB2YWx1ZSAtIHRoaXMuX2RlbGF5KTtcbiAgICAgIHRoaXMuX2RlbGF5ID0gdmFsdWU7XG4gICAgICByZXR1cm4gdGhpcztcbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcy5fZGVsYXk7XG4gIH07XG5cbiAgX3Byb3RvLmR1cmF0aW9uID0gZnVuY3Rpb24gZHVyYXRpb24odmFsdWUpIHtcbiAgICByZXR1cm4gYXJndW1lbnRzLmxlbmd0aCA/IHRoaXMudG90YWxEdXJhdGlvbih0aGlzLl9yZXBlYXQgPiAwID8gdmFsdWUgKyAodmFsdWUgKyB0aGlzLl9yRGVsYXkpICogdGhpcy5fcmVwZWF0IDogdmFsdWUpIDogdGhpcy50b3RhbER1cmF0aW9uKCkgJiYgdGhpcy5fZHVyO1xuICB9O1xuXG4gIF9wcm90by50b3RhbER1cmF0aW9uID0gZnVuY3Rpb24gdG90YWxEdXJhdGlvbih2YWx1ZSkge1xuICAgIGlmICghYXJndW1lbnRzLmxlbmd0aCkge1xuICAgICAgcmV0dXJuIHRoaXMuX3REdXI7XG4gICAgfVxuXG4gICAgdGhpcy5fZGlydHkgPSAwO1xuICAgIHJldHVybiBfc2V0RHVyYXRpb24odGhpcywgdGhpcy5fcmVwZWF0IDwgMCA/IHZhbHVlIDogKHZhbHVlIC0gdGhpcy5fcmVwZWF0ICogdGhpcy5fckRlbGF5KSAvICh0aGlzLl9yZXBlYXQgKyAxKSk7XG4gIH07XG5cbiAgX3Byb3RvLnRvdGFsVGltZSA9IGZ1bmN0aW9uIHRvdGFsVGltZShfdG90YWxUaW1lLCBzdXBwcmVzc0V2ZW50cykge1xuICAgIF93YWtlKCk7XG5cbiAgICBpZiAoIWFyZ3VtZW50cy5sZW5ndGgpIHtcbiAgICAgIHJldHVybiB0aGlzLl90VGltZTtcbiAgICB9XG5cbiAgICB2YXIgcGFyZW50ID0gdGhpcy5fZHA7XG5cbiAgICBpZiAocGFyZW50ICYmIHBhcmVudC5zbW9vdGhDaGlsZFRpbWluZyAmJiB0aGlzLl90cykge1xuICAgICAgX2FsaWduUGxheWhlYWQodGhpcywgX3RvdGFsVGltZSk7XG5cbiAgICAgICFwYXJlbnQuX2RwIHx8IHBhcmVudC5wYXJlbnQgfHwgX3Bvc3RBZGRDaGVja3MocGFyZW50LCB0aGlzKTsgLy8gZWRnZSBjYXNlOiBpZiB0aGlzIGlzIGEgY2hpbGQgb2YgYSB0aW1lbGluZSB0aGF0IGFscmVhZHkgY29tcGxldGVkLCBmb3IgZXhhbXBsZSwgd2UgbXVzdCByZS1hY3RpdmF0ZSB0aGUgcGFyZW50LlxuICAgICAgLy9pbiBjYXNlIGFueSBvZiB0aGUgYW5jZXN0b3IgdGltZWxpbmVzIGhhZCBjb21wbGV0ZWQgYnV0IHNob3VsZCBub3cgYmUgZW5hYmxlZCwgd2Ugc2hvdWxkIHJlc2V0IHRoZWlyIHRvdGFsVGltZSgpIHdoaWNoIHdpbGwgYWxzbyBlbnN1cmUgdGhhdCB0aGV5J3JlIGxpbmVkIHVwIHByb3Blcmx5IGFuZCBlbmFibGVkLiBTa2lwIGZvciBhbmltYXRpb25zIHRoYXQgYXJlIG9uIHRoZSByb290ICh3YXN0ZWZ1bCkuIEV4YW1wbGU6IGEgVGltZWxpbmVMaXRlLmV4cG9ydFJvb3QoKSBpcyBwZXJmb3JtZWQgd2hlbiB0aGVyZSdzIGEgcGF1c2VkIHR3ZWVuIG9uIHRoZSByb290LCB0aGUgZXhwb3J0IHdpbGwgbm90IGNvbXBsZXRlIHVudGlsIHRoYXQgdHdlZW4gaXMgdW5wYXVzZWQsIGJ1dCBpbWFnaW5lIGEgY2hpbGQgZ2V0cyByZXN0YXJ0ZWQgbGF0ZXIsIGFmdGVyIGFsbCBbdW5wYXVzZWRdIHR3ZWVucyBoYXZlIGNvbXBsZXRlZC4gVGhlIHN0YXJ0IG9mIHRoYXQgY2hpbGQgd291bGQgZ2V0IHB1c2hlZCBvdXQsIGJ1dCBvbmUgb2YgdGhlIGFuY2VzdG9ycyBtYXkgaGF2ZSBjb21wbGV0ZWQuXG5cbiAgICAgIHdoaWxlIChwYXJlbnQgJiYgcGFyZW50LnBhcmVudCkge1xuICAgICAgICBpZiAocGFyZW50LnBhcmVudC5fdGltZSAhPT0gcGFyZW50Ll9zdGFydCArIChwYXJlbnQuX3RzID49IDAgPyBwYXJlbnQuX3RUaW1lIC8gcGFyZW50Ll90cyA6IChwYXJlbnQudG90YWxEdXJhdGlvbigpIC0gcGFyZW50Ll90VGltZSkgLyAtcGFyZW50Ll90cykpIHtcbiAgICAgICAgICBwYXJlbnQudG90YWxUaW1lKHBhcmVudC5fdFRpbWUsIHRydWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgcGFyZW50ID0gcGFyZW50LnBhcmVudDtcbiAgICAgIH1cblxuICAgICAgaWYgKCF0aGlzLnBhcmVudCAmJiB0aGlzLl9kcC5hdXRvUmVtb3ZlQ2hpbGRyZW4gJiYgKHRoaXMuX3RzID4gMCAmJiBfdG90YWxUaW1lIDwgdGhpcy5fdER1ciB8fCB0aGlzLl90cyA8IDAgJiYgX3RvdGFsVGltZSA+IDAgfHwgIXRoaXMuX3REdXIgJiYgIV90b3RhbFRpbWUpKSB7XG4gICAgICAgIC8vaWYgdGhlIGFuaW1hdGlvbiBkb2Vzbid0IGhhdmUgYSBwYXJlbnQsIHB1dCBpdCBiYWNrIGludG8gaXRzIGxhc3QgcGFyZW50IChyZWNvcmRlZCBhcyBfZHAgZm9yIGV4YWN0bHkgY2FzZXMgbGlrZSB0aGlzKS4gTGltaXQgdG8gcGFyZW50cyB3aXRoIGF1dG9SZW1vdmVDaGlsZHJlbiAobGlrZSBnbG9iYWxUaW1lbGluZSkgc28gdGhhdCBpZiB0aGUgdXNlciBtYW51YWxseSByZW1vdmVzIGFuIGFuaW1hdGlvbiBmcm9tIGEgdGltZWxpbmUgYW5kIHRoZW4gYWx0ZXJzIGl0cyBwbGF5aGVhZCwgaXQgZG9lc24ndCBnZXQgYWRkZWQgYmFjayBpbi5cbiAgICAgICAgX2FkZFRvVGltZWxpbmUodGhpcy5fZHAsIHRoaXMsIHRoaXMuX3N0YXJ0IC0gdGhpcy5fZGVsYXkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLl90VGltZSAhPT0gX3RvdGFsVGltZSB8fCAhdGhpcy5fZHVyICYmICFzdXBwcmVzc0V2ZW50cyB8fCB0aGlzLl9pbml0dGVkICYmIE1hdGguYWJzKHRoaXMuX3pUaW1lKSA9PT0gX3RpbnlOdW0gfHwgIXRoaXMuX2luaXR0ZWQgJiYgdGhpcy5fZHVyICYmIF90b3RhbFRpbWUgfHwgIV90b3RhbFRpbWUgJiYgIXRoaXMuX2luaXR0ZWQgJiYgKHRoaXMuYWRkIHx8IHRoaXMuX3B0TG9va3VwKSkge1xuICAgICAgLy8gY2hlY2sgZm9yIF9wdExvb2t1cCBvbiBhIFR3ZWVuIGluc3RhbmNlIHRvIGVuc3VyZSBpdCBoYXMgYWN0dWFsbHkgZmluaXNoZWQgYmVpbmcgaW5zdGFudGlhdGVkLCBvdGhlcndpc2UgaWYgdGhpcy5yZXZlcnNlKCkgZ2V0cyBjYWxsZWQgaW4gdGhlIEFuaW1hdGlvbiBjb25zdHJ1Y3RvciwgaXQgY291bGQgdHJpZ2dlciBhIHJlbmRlcigpIGhlcmUgZXZlbiB0aG91Z2ggdGhlIF90YXJnZXRzIHdlcmVuJ3QgcG9wdWxhdGVkLCB0aHVzIHdoZW4gX2luaXQoKSBpcyBjYWxsZWQgdGhlcmUgd29uJ3QgYmUgYW55IFByb3BUd2VlbnMgKGl0J2xsIGFjdCBsaWtlIHRoZSB0d2VlbiBpcyBub24tZnVuY3Rpb25hbClcbiAgICAgIHRoaXMuX3RzIHx8ICh0aGlzLl9wVGltZSA9IF90b3RhbFRpbWUpOyAvLyBvdGhlcndpc2UsIGlmIGFuIGFuaW1hdGlvbiBpcyBwYXVzZWQsIHRoZW4gdGhlIHBsYXloZWFkIGlzIG1vdmVkIGJhY2sgdG8gemVybywgdGhlbiByZXN1bWVkLCBpdCdkIHJldmVydCBiYWNrIHRvIHRoZSBvcmlnaW5hbCB0aW1lIGF0IHRoZSBwYXVzZVxuICAgICAgLy9pZiAoIXRoaXMuX2xvY2spIHsgLy8gYXZvaWQgZW5kbGVzcyByZWN1cnNpb24gKG5vdCBzdXJlIHdlIG5lZWQgdGhpcyB5ZXQgb3IgaWYgaXQncyB3b3J0aCB0aGUgcGVyZm9ybWFuY2UgaGl0KVxuICAgICAgLy8gICB0aGlzLl9sb2NrID0gMTtcblxuICAgICAgX2xhenlTYWZlUmVuZGVyKHRoaXMsIF90b3RhbFRpbWUsIHN1cHByZXNzRXZlbnRzKTsgLy8gICB0aGlzLl9sb2NrID0gMDtcbiAgICAgIC8vfVxuXG4gICAgfVxuXG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvLnRpbWUgPSBmdW5jdGlvbiB0aW1lKHZhbHVlLCBzdXBwcmVzc0V2ZW50cykge1xuICAgIHJldHVybiBhcmd1bWVudHMubGVuZ3RoID8gdGhpcy50b3RhbFRpbWUoTWF0aC5taW4odGhpcy50b3RhbER1cmF0aW9uKCksIHZhbHVlICsgX2VsYXBzZWRDeWNsZUR1cmF0aW9uKHRoaXMpKSAlICh0aGlzLl9kdXIgKyB0aGlzLl9yRGVsYXkpIHx8ICh2YWx1ZSA/IHRoaXMuX2R1ciA6IDApLCBzdXBwcmVzc0V2ZW50cykgOiB0aGlzLl90aW1lOyAvLyBub3RlOiBpZiB0aGUgbW9kdWx1cyByZXN1bHRzIGluIDAsIHRoZSBwbGF5aGVhZCBjb3VsZCBiZSBleGFjdGx5IGF0IHRoZSBlbmQgb3IgdGhlIGJlZ2lubmluZywgYW5kIHdlIGFsd2F5cyBkZWZlciB0byB0aGUgRU5EIHdpdGggYSBub24temVybyB2YWx1ZSwgb3RoZXJ3aXNlIGlmIHlvdSBzZXQgdGhlIHRpbWUoKSB0byB0aGUgdmVyeSBlbmQgKGR1cmF0aW9uKCkpLCBpdCB3b3VsZCByZW5kZXIgYXQgdGhlIFNUQVJUIVxuICB9O1xuXG4gIF9wcm90by50b3RhbFByb2dyZXNzID0gZnVuY3Rpb24gdG90YWxQcm9ncmVzcyh2YWx1ZSwgc3VwcHJlc3NFdmVudHMpIHtcbiAgICByZXR1cm4gYXJndW1lbnRzLmxlbmd0aCA/IHRoaXMudG90YWxUaW1lKHRoaXMudG90YWxEdXJhdGlvbigpICogdmFsdWUsIHN1cHByZXNzRXZlbnRzKSA6IHRoaXMudG90YWxEdXJhdGlvbigpID8gTWF0aC5taW4oMSwgdGhpcy5fdFRpbWUgLyB0aGlzLl90RHVyKSA6IHRoaXMucmF3VGltZSgpID49IDAgJiYgdGhpcy5faW5pdHRlZCA/IDEgOiAwO1xuICB9O1xuXG4gIF9wcm90by5wcm9ncmVzcyA9IGZ1bmN0aW9uIHByb2dyZXNzKHZhbHVlLCBzdXBwcmVzc0V2ZW50cykge1xuICAgIHJldHVybiBhcmd1bWVudHMubGVuZ3RoID8gdGhpcy50b3RhbFRpbWUodGhpcy5kdXJhdGlvbigpICogKHRoaXMuX3lveW8gJiYgISh0aGlzLml0ZXJhdGlvbigpICYgMSkgPyAxIC0gdmFsdWUgOiB2YWx1ZSkgKyBfZWxhcHNlZEN5Y2xlRHVyYXRpb24odGhpcyksIHN1cHByZXNzRXZlbnRzKSA6IHRoaXMuZHVyYXRpb24oKSA/IE1hdGgubWluKDEsIHRoaXMuX3RpbWUgLyB0aGlzLl9kdXIpIDogdGhpcy5yYXdUaW1lKCkgPiAwID8gMSA6IDA7XG4gIH07XG5cbiAgX3Byb3RvLml0ZXJhdGlvbiA9IGZ1bmN0aW9uIGl0ZXJhdGlvbih2YWx1ZSwgc3VwcHJlc3NFdmVudHMpIHtcbiAgICB2YXIgY3ljbGVEdXJhdGlvbiA9IHRoaXMuZHVyYXRpb24oKSArIHRoaXMuX3JEZWxheTtcblxuICAgIHJldHVybiBhcmd1bWVudHMubGVuZ3RoID8gdGhpcy50b3RhbFRpbWUodGhpcy5fdGltZSArICh2YWx1ZSAtIDEpICogY3ljbGVEdXJhdGlvbiwgc3VwcHJlc3NFdmVudHMpIDogdGhpcy5fcmVwZWF0ID8gX2FuaW1hdGlvbkN5Y2xlKHRoaXMuX3RUaW1lLCBjeWNsZUR1cmF0aW9uKSArIDEgOiAxO1xuICB9IC8vIHBvdGVudGlhbCBmdXR1cmUgYWRkaXRpb246XG4gIC8vIGlzUGxheWluZ0JhY2t3YXJkcygpIHtcbiAgLy8gXHRsZXQgYW5pbWF0aW9uID0gdGhpcyxcbiAgLy8gXHRcdG9yaWVudGF0aW9uID0gMTsgLy8gMSA9IGZvcndhcmQsIC0xID0gYmFja3dhcmRcbiAgLy8gXHR3aGlsZSAoYW5pbWF0aW9uKSB7XG4gIC8vIFx0XHRvcmllbnRhdGlvbiAqPSBhbmltYXRpb24ucmV2ZXJzZWQoKSB8fCAoYW5pbWF0aW9uLnJlcGVhdCgpICYmICEoYW5pbWF0aW9uLml0ZXJhdGlvbigpICYgMSkpID8gLTEgOiAxO1xuICAvLyBcdFx0YW5pbWF0aW9uID0gYW5pbWF0aW9uLnBhcmVudDtcbiAgLy8gXHR9XG4gIC8vIFx0cmV0dXJuIG9yaWVudGF0aW9uIDwgMDtcbiAgLy8gfVxuICA7XG5cbiAgX3Byb3RvLnRpbWVTY2FsZSA9IGZ1bmN0aW9uIHRpbWVTY2FsZSh2YWx1ZSwgc3VwcHJlc3NFdmVudHMpIHtcbiAgICBpZiAoIWFyZ3VtZW50cy5sZW5ndGgpIHtcbiAgICAgIHJldHVybiB0aGlzLl9ydHMgPT09IC1fdGlueU51bSA/IDAgOiB0aGlzLl9ydHM7IC8vIHJlY29yZGVkIHRpbWVTY2FsZS4gU3BlY2lhbCBjYXNlOiBpZiBzb21lb25lIGNhbGxzIHJldmVyc2UoKSBvbiBhbiBhbmltYXRpb24gd2l0aCB0aW1lU2NhbGUgb2YgMCwgd2UgYXNzaWduIGl0IC1fdGlueU51bSB0byByZW1lbWJlciBpdCdzIHJldmVyc2VkLlxuICAgIH1cblxuICAgIGlmICh0aGlzLl9ydHMgPT09IHZhbHVlKSB7XG4gICAgICByZXR1cm4gdGhpcztcbiAgICB9XG5cbiAgICB2YXIgdFRpbWUgPSB0aGlzLnBhcmVudCAmJiB0aGlzLl90cyA/IF9wYXJlbnRUb0NoaWxkVG90YWxUaW1lKHRoaXMucGFyZW50Ll90aW1lLCB0aGlzKSA6IHRoaXMuX3RUaW1lLFxuICAgICAgICAvLyBtYWtlIHN1cmUgdG8gZG8gdGhlIHBhcmVudFRvQ2hpbGRUb3RhbFRpbWUoKSBCRUZPUkUgc2V0dGluZyB0aGUgbmV3IF90cyBiZWNhdXNlIHRoZSBvbGQgb25lIG11c3QgYmUgdXNlZCBpbiB0aGF0IGNhbGN1bGF0aW9uLlxuICAgIHdhc1JldmVyc2VkID0gdGhpcy5fcnRzIDwgMDsgLy8gZnV0dXJlIGFkZGl0aW9uPyBVcCBzaWRlOiBmYXN0IGFuZCBtaW5pbWFsIGZpbGUgc2l6ZS4gRG93biBzaWRlOiBvbmx5IHdvcmtzIG9uIHRoaXMgYW5pbWF0aW9uOyBpZiBhIHRpbWVsaW5lIGlzIHJldmVyc2VkLCBmb3IgZXhhbXBsZSwgaXRzIGNoaWxkcmVucycgb25SZXZlcnNlIHdvdWxkbid0IGdldCBjYWxsZWQuXG4gICAgLy8oK3ZhbHVlIDwgMCAmJiB0aGlzLl9ydHMgPj0gMCkgJiYgX2NhbGxiYWNrKHRoaXMsIFwib25SZXZlcnNlXCIsIHRydWUpO1xuICAgIC8vIHByaW9yaXRpemUgcmVuZGVyaW5nIHdoZXJlIHRoZSBwYXJlbnQncyBwbGF5aGVhZCBsaW5lcyB1cCBpbnN0ZWFkIG9mIHRoaXMuX3RUaW1lIGJlY2F1c2UgdGhlcmUgY291bGQgYmUgYSB0d2VlbiB0aGF0J3MgYW5pbWF0aW5nIGFub3RoZXIgdHdlZW4ncyB0aW1lU2NhbGUgaW4gdGhlIHNhbWUgcmVuZGVyaW5nIGxvb3AgKHNhbWUgcGFyZW50KSwgdGh1cyBpZiB0aGUgdGltZVNjYWxlIHR3ZWVuIHJlbmRlcnMgZmlyc3QsIGl0IHdvdWxkIGFsdGVyIF9zdGFydCBCRUZPUkUgX3RUaW1lIHdhcyBzZXQgb24gdGhhdCB0aWNrIChpbiB0aGUgcmVuZGVyaW5nIGxvb3ApLCBlZmZlY3RpdmVseSBmcmVlemluZyBpdCB1bnRpbCB0aGUgdGltZVNjYWxlIHR3ZWVuIGZpbmlzaGVzLlxuXG4gICAgdGhpcy5fcnRzID0gK3ZhbHVlIHx8IDA7XG4gICAgdGhpcy5fdHMgPSB0aGlzLl9wcyB8fCB2YWx1ZSA9PT0gLV90aW55TnVtID8gMCA6IHRoaXMuX3J0czsgLy8gX3RzIGlzIHRoZSBmdW5jdGlvbmFsIHRpbWVTY2FsZSB3aGljaCB3b3VsZCBiZSAwIGlmIHRoZSBhbmltYXRpb24gaXMgcGF1c2VkLlxuXG4gICAgdmFyIHREdXIgPSB0aGlzLnRvdGFsRHVyYXRpb24oKTtcbiAgICBpZiAod2FzUmV2ZXJzZWQgIT09IHRoaXMuX3J0cyA8IDAgfHwgdFRpbWUgPiAwICYmIHRUaW1lIDwgdER1cikgdGhpcy50b3RhbFRpbWUoX2NsYW1wKC1NYXRoLmFicyh0aGlzLl9kZWxheSksIHREdXIsIHRUaW1lKSwgc3VwcHJlc3NFdmVudHMgIT09IGZhbHNlKTtcblxuICAgIF9zZXRFbmQodGhpcyk7IC8vIGlmIHBhcmVudC5zbW9vdGhDaGlsZFRpbWluZyB3YXMgZmFsc2UsIHRoZSBlbmQgdGltZSBkaWRuJ3QgZ2V0IHVwZGF0ZWQgaW4gdGhlIF9hbGlnblBsYXloZWFkKCkgbWV0aG9kLCBzbyBkbyBpdCBoZXJlLlxuXG5cbiAgICByZXR1cm4gX3JlY2FjaGVBbmNlc3RvcnModGhpcyk7XG4gIH07XG5cbiAgX3Byb3RvLnBhdXNlZCA9IGZ1bmN0aW9uIHBhdXNlZCh2YWx1ZSkge1xuICAgIGlmICghYXJndW1lbnRzLmxlbmd0aCkge1xuICAgICAgcmV0dXJuIHRoaXMuX3BzO1xuICAgIH0gLy8gcG9zc2libGUgZnV0dXJlIGFkZGl0aW9uIC0gaWYgYW4gYW5pbWF0aW9uIGlzIHJlbW92ZWQgZnJvbSBpdHMgcGFyZW50IGFuZCB0aGVuIC5yZXN0YXJ0KCkgb3IgLnBsYXkoKSBvciAucmVzdW1lKCkgaXMgY2FsbGVkLCBwZXJoYXBzIHdlIHNob3VsZCBmb3JjZSBpdCBiYWNrIGludG8gdGhlIGdsb2JhbFRpbWVsaW5lIGJ1dCBiZSBjYXJlZnVsIGJlY2F1c2Ugd2hhdCBpZiBpdCdzIGFscmVhZHkgYXQgaXRzIGVuZD8gV2UgZG9uJ3Qgd2FudCBpdCB0byBqdXN0IHBlcnNpc3QgZm9yZXZlciBhbmQgbm90IGdldCByZWxlYXNlZCBmb3IgR0MuXG4gICAgLy8gIXRoaXMucGFyZW50ICYmICF2YWx1ZSAmJiB0aGlzLl90VGltZSA8IHRoaXMuX3REdXIgJiYgdGhpcyAhPT0gX2dsb2JhbFRpbWVsaW5lICYmIF9nbG9iYWxUaW1lbGluZS5hZGQodGhpcyk7XG5cblxuICAgIGlmICh0aGlzLl9wcyAhPT0gdmFsdWUpIHtcbiAgICAgIHRoaXMuX3BzID0gdmFsdWU7XG5cbiAgICAgIGlmICh2YWx1ZSkge1xuICAgICAgICB0aGlzLl9wVGltZSA9IHRoaXMuX3RUaW1lIHx8IE1hdGgubWF4KC10aGlzLl9kZWxheSwgdGhpcy5yYXdUaW1lKCkpOyAvLyBpZiB0aGUgcGF1c2Ugb2NjdXJzIGR1cmluZyB0aGUgZGVsYXkgcGhhc2UsIG1ha2Ugc3VyZSB0aGF0J3MgZmFjdG9yZWQgaW4gd2hlbiByZXN1bWluZy5cblxuICAgICAgICB0aGlzLl90cyA9IHRoaXMuX2FjdCA9IDA7IC8vIF90cyBpcyB0aGUgZnVuY3Rpb25hbCB0aW1lU2NhbGUsIHNvIGEgcGF1c2VkIHR3ZWVuIHdvdWxkIGVmZmVjdGl2ZWx5IGhhdmUgYSB0aW1lU2NhbGUgb2YgMC4gV2UgcmVjb3JkIHRoZSBcInJlYWxcIiB0aW1lU2NhbGUgYXMgX3J0cyAocmVjb3JkZWQgdGltZSBzY2FsZSlcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIF93YWtlKCk7XG5cbiAgICAgICAgdGhpcy5fdHMgPSB0aGlzLl9ydHM7IC8vb25seSBkZWZlciB0byBfcFRpbWUgKHBhdXNlVGltZSkgaWYgdFRpbWUgaXMgemVyby4gUmVtZW1iZXIsIHNvbWVvbmUgY291bGQgcGF1c2UoKSBhbiBhbmltYXRpb24sIHRoZW4gc2NydWIgdGhlIHBsYXloZWFkIGFuZCByZXN1bWUoKS4gSWYgdGhlIHBhcmVudCBkb2Vzbid0IGhhdmUgc21vb3RoQ2hpbGRUaW1pbmcsIHdlIHJlbmRlciBhdCB0aGUgcmF3VGltZSgpIGJlY2F1c2UgdGhlIHN0YXJ0VGltZSB3b24ndCBnZXQgdXBkYXRlZC5cbiAgICAgICAgLy8gQXQgcHJvZ3Jlc3M9PT0xLCBudWRnZSBfdFRpbWUgc28gdGhlIHJlc3VtZSByZW5kZXIgcnVucyAoYXV0b1JlbW92ZUNoaWxkcmVuIC8gcHJvZ3Jlc3MoMSkucGF1c2UoKS5wbGF5KCkpLiBEb24ndCBzdXBwcmVzcyBpZiBhIG5ldmVyLXJlbmRlcmVkIHplcm8tZHVyYXRpb24gY2hpbGQgKGUuZy4gZGVsYXllZENhbGwoMCkgc2NoZWR1bGVkIHdoaWxlIGlkbGUpIHNpdHMgb24gdGhlIHBsYXloZWFkIFx1MjAxNCBzdXBwcmVzcyB3b3VsZCBjb21wbGV0ZSBpdCBzaWxlbnRseSBhbmQgaXQgd291bGQgbmV2ZXIgZmlyZS5cblxuICAgICAgICB2YXIgdFRpbWUgPSB0aGlzLnBhcmVudCAmJiAhdGhpcy5wYXJlbnQuc21vb3RoQ2hpbGRUaW1pbmcgPyB0aGlzLnJhd1RpbWUoKSA6IHRoaXMuX3RUaW1lIHx8IHRoaXMuX3BUaW1lLFxuICAgICAgICAgICAgc3VwcHJlc3MgPSB0aGlzLnByb2dyZXNzKCkgPT09IDEgJiYgTWF0aC5hYnModGhpcy5felRpbWUpICE9PSBfdGlueU51bSxcbiAgICAgICAgICAgIGNoaWxkO1xuXG4gICAgICAgIGlmIChzdXBwcmVzcykge1xuICAgICAgICAgIHRoaXMuX3RUaW1lIC09IF90aW55TnVtO1xuICAgICAgICAgIGNoaWxkID0gdGhpcy5fZmlyc3Q7XG5cbiAgICAgICAgICB3aGlsZSAoY2hpbGQpIHtcbiAgICAgICAgICAgIGlmICghY2hpbGQuX2R1ciAmJiBjaGlsZC5felRpbWUgPCAwICYmIGNoaWxkLl90cyAmJiBjaGlsZC5fc3RhcnQgPD0gdFRpbWUgKyBfdGlueU51bSkge1xuICAgICAgICAgICAgICBzdXBwcmVzcyA9IGZhbHNlO1xuICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY2hpbGQgPSBjaGlsZC5fbmV4dDtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLnRvdGFsVGltZSh0VGltZSwgc3VwcHJlc3MpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHJldHVybiB0aGlzO1xuICB9O1xuXG4gIF9wcm90by5zdGFydFRpbWUgPSBmdW5jdGlvbiBzdGFydFRpbWUodmFsdWUpIHtcbiAgICBpZiAoYXJndW1lbnRzLmxlbmd0aCkge1xuICAgICAgdGhpcy5fc3RhcnQgPSBfcm91bmRQcmVjaXNlKHZhbHVlKTtcbiAgICAgIHZhciBwYXJlbnQgPSB0aGlzLnBhcmVudCB8fCB0aGlzLl9kcDtcbiAgICAgIHBhcmVudCAmJiAocGFyZW50Ll9zb3J0IHx8ICF0aGlzLnBhcmVudCkgJiYgX2FkZFRvVGltZWxpbmUocGFyZW50LCB0aGlzLCB0aGlzLl9zdGFydCAtIHRoaXMuX2RlbGF5KTtcbiAgICAgIHJldHVybiB0aGlzO1xuICAgIH1cblxuICAgIHJldHVybiB0aGlzLl9zdGFydDtcbiAgfTtcblxuICBfcHJvdG8uZW5kVGltZSA9IGZ1bmN0aW9uIGVuZFRpbWUoaW5jbHVkZVJlcGVhdHMpIHtcbiAgICByZXR1cm4gdGhpcy5fc3RhcnQgKyAoX2lzTm90RmFsc2UoaW5jbHVkZVJlcGVhdHMpID8gdGhpcy50b3RhbER1cmF0aW9uKCkgOiB0aGlzLmR1cmF0aW9uKCkpIC8gTWF0aC5hYnModGhpcy5fdHMgfHwgMSk7XG4gIH07XG5cbiAgX3Byb3RvLnJhd1RpbWUgPSBmdW5jdGlvbiByYXdUaW1lKHdyYXBSZXBlYXRzKSB7XG4gICAgdmFyIHBhcmVudCA9IHRoaXMucGFyZW50IHx8IHRoaXMuX2RwOyAvLyBfZHAgPSBkZXRhY2hlZCBwYXJlbnRcblxuICAgIHJldHVybiAhcGFyZW50ID8gdGhpcy5fdFRpbWUgOiB3cmFwUmVwZWF0cyAmJiAoIXRoaXMuX3RzIHx8IHRoaXMuX3JlcGVhdCAmJiB0aGlzLl90aW1lICYmIHRoaXMudG90YWxQcm9ncmVzcygpIDwgMSkgPyB0aGlzLl90VGltZSAlICh0aGlzLl9kdXIgKyB0aGlzLl9yRGVsYXkpIDogIXRoaXMuX3RzID8gdGhpcy5fdFRpbWUgOiBfcGFyZW50VG9DaGlsZFRvdGFsVGltZShwYXJlbnQucmF3VGltZSh3cmFwUmVwZWF0cyksIHRoaXMpO1xuICB9O1xuXG4gIF9wcm90by5yZXZlcnQgPSBmdW5jdGlvbiByZXZlcnQoY29uZmlnKSB7XG4gICAgaWYgKGNvbmZpZyA9PT0gdm9pZCAwKSB7XG4gICAgICBjb25maWcgPSBfcmV2ZXJ0Q29uZmlnO1xuICAgIH1cblxuICAgIHZhciBwcmV2SXNSZXZlcnRpbmcgPSBfcmV2ZXJ0aW5nO1xuICAgIF9yZXZlcnRpbmcgPSBjb25maWc7XG5cbiAgICBpZiAoX2lzUmV2ZXJ0V29ydGh5KHRoaXMpKSB7XG4gICAgICB0aGlzLnRpbWVsaW5lICYmIHRoaXMudGltZWxpbmUucmV2ZXJ0KGNvbmZpZyk7XG4gICAgICB0aGlzLnRvdGFsVGltZSgtMC4wMSwgY29uZmlnLnN1cHByZXNzRXZlbnRzKTtcbiAgICB9XG5cbiAgICB0aGlzLmRhdGEgIT09IFwibmVzdGVkXCIgJiYgY29uZmlnLmtpbGwgIT09IGZhbHNlICYmIHRoaXMua2lsbCgpO1xuICAgIF9yZXZlcnRpbmcgPSBwcmV2SXNSZXZlcnRpbmc7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvLmdsb2JhbFRpbWUgPSBmdW5jdGlvbiBnbG9iYWxUaW1lKHJhd1RpbWUpIHtcbiAgICB2YXIgYW5pbWF0aW9uID0gdGhpcyxcbiAgICAgICAgdGltZSA9IGFyZ3VtZW50cy5sZW5ndGggPyByYXdUaW1lIDogYW5pbWF0aW9uLnJhd1RpbWUoKTtcblxuICAgIHdoaWxlIChhbmltYXRpb24pIHtcbiAgICAgIHRpbWUgPSBhbmltYXRpb24uX3N0YXJ0ICsgdGltZSAvIChNYXRoLmFicyhhbmltYXRpb24uX3RzKSB8fCAxKTtcbiAgICAgIGFuaW1hdGlvbiA9IGFuaW1hdGlvbi5fZHA7XG4gICAgfVxuXG4gICAgcmV0dXJuICF0aGlzLnBhcmVudCAmJiB0aGlzLl9zYXQgPyB0aGlzLl9zYXQuZ2xvYmFsVGltZShyYXdUaW1lKSA6IHRpbWU7IC8vIHRoZSBfc3RhcnRBdCB0d2VlbnMgZm9yIC5mcm9tVG8oKSBhbmQgLmZyb20oKSB0aGF0IGhhdmUgaW1tZWRpYXRlUmVuZGVyIHNob3VsZCBhbHdheXMgYmUgRklSU1QgaW4gdGhlIHRpbWVsaW5lIChpbXBvcnRhbnQgZm9yIGNvbnRleHQucmV2ZXJ0KCkpLiBcIl9zYXRcIiBzdGFuZHMgZm9yIF9zdGFydEF0VHdlZW4sIHJlZmVycmluZyB0byB0aGUgcGFyZW50IHR3ZWVuIHRoYXQgY3JlYXRlZCB0aGUgX3N0YXJ0QXQuIFdlIG11c3QgZGlzY2VybiBpZiB0aGF0IHR3ZWVuIGhhZCBpbW1lZGlhdGVSZW5kZXIgc28gdGhhdCB3ZSBjYW4ga25vdyB3aGV0aGVyIG9yIG5vdCB0byBwcmlvcml0aXplIGl0IGluIHJldmVydCgpLlxuICB9O1xuXG4gIF9wcm90by5yZXBlYXQgPSBmdW5jdGlvbiByZXBlYXQodmFsdWUpIHtcbiAgICBpZiAoYXJndW1lbnRzLmxlbmd0aCkge1xuICAgICAgdGhpcy5fcmVwZWF0ID0gdmFsdWUgPT09IEluZmluaXR5ID8gLTIgOiB2YWx1ZTtcbiAgICAgIHJldHVybiBfb25VcGRhdGVUb3RhbER1cmF0aW9uKHRoaXMpO1xuICAgIH1cblxuICAgIHJldHVybiB0aGlzLl9yZXBlYXQgPT09IC0yID8gSW5maW5pdHkgOiB0aGlzLl9yZXBlYXQ7XG4gIH07XG5cbiAgX3Byb3RvLnJlcGVhdERlbGF5ID0gZnVuY3Rpb24gcmVwZWF0RGVsYXkodmFsdWUpIHtcbiAgICBpZiAoYXJndW1lbnRzLmxlbmd0aCkge1xuICAgICAgdmFyIHRpbWUgPSB0aGlzLl90aW1lO1xuICAgICAgdGhpcy5fckRlbGF5ID0gdmFsdWU7XG5cbiAgICAgIF9vblVwZGF0ZVRvdGFsRHVyYXRpb24odGhpcyk7XG5cbiAgICAgIHJldHVybiB0aW1lID8gdGhpcy50aW1lKHRpbWUpIDogdGhpcztcbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcy5fckRlbGF5O1xuICB9O1xuXG4gIF9wcm90by55b3lvID0gZnVuY3Rpb24geW95byh2YWx1ZSkge1xuICAgIGlmIChhcmd1bWVudHMubGVuZ3RoKSB7XG4gICAgICB0aGlzLl95b3lvID0gdmFsdWU7XG4gICAgICByZXR1cm4gdGhpcztcbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcy5feW95bztcbiAgfTtcblxuICBfcHJvdG8uc2VlayA9IGZ1bmN0aW9uIHNlZWsocG9zaXRpb24sIHN1cHByZXNzRXZlbnRzKSB7XG4gICAgcmV0dXJuIHRoaXMudG90YWxUaW1lKF9wYXJzZVBvc2l0aW9uKHRoaXMsIHBvc2l0aW9uKSwgX2lzTm90RmFsc2Uoc3VwcHJlc3NFdmVudHMpKTtcbiAgfTtcblxuICBfcHJvdG8ucmVzdGFydCA9IGZ1bmN0aW9uIHJlc3RhcnQoaW5jbHVkZURlbGF5LCBzdXBwcmVzc0V2ZW50cykge1xuICAgIHRoaXMucGxheSgpLnRvdGFsVGltZShpbmNsdWRlRGVsYXkgPyAtdGhpcy5fZGVsYXkgOiAwLCBfaXNOb3RGYWxzZShzdXBwcmVzc0V2ZW50cykpO1xuICAgIHRoaXMuX2R1ciB8fCAodGhpcy5felRpbWUgPSAtX3RpbnlOdW0pOyAvLyBlbnN1cmVzIG9uQ29tcGxldGUgZmlyZXMgb24gYSB6ZXJvLWR1cmF0aW9uIGFuaW1hdGlvbiB0aGF0IGdldHMgcmVzdGFydGVkLlxuXG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvLnBsYXkgPSBmdW5jdGlvbiBwbGF5KGZyb20sIHN1cHByZXNzRXZlbnRzKSB7XG4gICAgZnJvbSAhPSBudWxsICYmIHRoaXMuc2Vlayhmcm9tLCBzdXBwcmVzc0V2ZW50cyk7XG4gICAgcmV0dXJuIHRoaXMucmV2ZXJzZWQoZmFsc2UpLnBhdXNlZChmYWxzZSk7XG4gIH07XG5cbiAgX3Byb3RvLnJldmVyc2UgPSBmdW5jdGlvbiByZXZlcnNlKGZyb20sIHN1cHByZXNzRXZlbnRzKSB7XG4gICAgZnJvbSAhPSBudWxsICYmIHRoaXMuc2Vlayhmcm9tIHx8IHRoaXMudG90YWxEdXJhdGlvbigpLCBzdXBwcmVzc0V2ZW50cyk7XG4gICAgcmV0dXJuIHRoaXMucmV2ZXJzZWQodHJ1ZSkucGF1c2VkKGZhbHNlKTtcbiAgfTtcblxuICBfcHJvdG8ucGF1c2UgPSBmdW5jdGlvbiBwYXVzZShhdFRpbWUsIHN1cHByZXNzRXZlbnRzKSB7XG4gICAgYXRUaW1lICE9IG51bGwgJiYgdGhpcy5zZWVrKGF0VGltZSwgc3VwcHJlc3NFdmVudHMpO1xuICAgIHJldHVybiB0aGlzLnBhdXNlZCh0cnVlKTtcbiAgfTtcblxuICBfcHJvdG8ucmVzdW1lID0gZnVuY3Rpb24gcmVzdW1lKCkge1xuICAgIHJldHVybiB0aGlzLnBhdXNlZChmYWxzZSk7XG4gIH07XG5cbiAgX3Byb3RvLnJldmVyc2VkID0gZnVuY3Rpb24gcmV2ZXJzZWQodmFsdWUpIHtcbiAgICBpZiAoYXJndW1lbnRzLmxlbmd0aCkge1xuICAgICAgISF2YWx1ZSAhPT0gdGhpcy5yZXZlcnNlZCgpICYmIHRoaXMudGltZVNjYWxlKC10aGlzLl9ydHMgfHwgKHZhbHVlID8gLV90aW55TnVtIDogMCkpOyAvLyBpbiBjYXNlIHRpbWVTY2FsZSBpcyB6ZXJvLCByZXZlcnNpbmcgd291bGQgaGF2ZSBubyBlZmZlY3Qgc28gd2UgdXNlIF90aW55TnVtLlxuXG4gICAgICByZXR1cm4gdGhpcztcbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcy5fcnRzIDwgMDtcbiAgfTtcblxuICBfcHJvdG8uaW52YWxpZGF0ZSA9IGZ1bmN0aW9uIGludmFsaWRhdGUoKSB7XG4gICAgdGhpcy5faW5pdHRlZCA9IHRoaXMuX2FjdCA9IDA7XG4gICAgdGhpcy5felRpbWUgPSAtX3RpbnlOdW07XG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvLmlzQWN0aXZlID0gZnVuY3Rpb24gaXNBY3RpdmUoKSB7XG4gICAgdmFyIHBhcmVudCA9IHRoaXMucGFyZW50IHx8IHRoaXMuX2RwLFxuICAgICAgICBzdGFydCA9IHRoaXMuX3N0YXJ0LFxuICAgICAgICByYXdUaW1lO1xuICAgIHJldHVybiAhISghcGFyZW50IHx8IHRoaXMuX3RzICYmIHRoaXMuX2luaXR0ZWQgJiYgcGFyZW50LmlzQWN0aXZlKCkgJiYgKHJhd1RpbWUgPSBwYXJlbnQucmF3VGltZSh0cnVlKSkgPj0gc3RhcnQgJiYgcmF3VGltZSA8IHRoaXMuZW5kVGltZSh0cnVlKSAtIF90aW55TnVtKTtcbiAgfTtcblxuICBfcHJvdG8uZXZlbnRDYWxsYmFjayA9IGZ1bmN0aW9uIGV2ZW50Q2FsbGJhY2sodHlwZSwgY2FsbGJhY2ssIHBhcmFtcykge1xuICAgIHZhciB2YXJzID0gdGhpcy52YXJzO1xuXG4gICAgaWYgKGFyZ3VtZW50cy5sZW5ndGggPiAxKSB7XG4gICAgICBpZiAoIWNhbGxiYWNrKSB7XG4gICAgICAgIGRlbGV0ZSB2YXJzW3R5cGVdO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdmFyc1t0eXBlXSA9IGNhbGxiYWNrO1xuICAgICAgICBwYXJhbXMgJiYgKHZhcnNbdHlwZSArIFwiUGFyYW1zXCJdID0gcGFyYW1zKTtcbiAgICAgICAgdHlwZSA9PT0gXCJvblVwZGF0ZVwiICYmICh0aGlzLl9vblVwZGF0ZSA9IGNhbGxiYWNrKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHRoaXM7XG4gICAgfVxuXG4gICAgcmV0dXJuIHZhcnNbdHlwZV07XG4gIH07XG5cbiAgX3Byb3RvLnRoZW4gPSBmdW5jdGlvbiB0aGVuKG9uRnVsZmlsbGVkKSB7XG4gICAgdmFyIHNlbGYgPSB0aGlzLFxuICAgICAgICBwcmV2UHJvbSA9IHNlbGYuX3Byb207XG4gICAgcmV0dXJuIG5ldyBQcm9taXNlKGZ1bmN0aW9uIChyZXNvbHZlKSB7XG4gICAgICB2YXIgZiA9IF9pc0Z1bmN0aW9uKG9uRnVsZmlsbGVkKSA/IG9uRnVsZmlsbGVkIDogX3Bhc3NUaHJvdWdoLFxuICAgICAgICAgIF9yZXNvbHZlID0gZnVuY3Rpb24gX3Jlc29sdmUoKSB7XG4gICAgICAgIHZhciBfdGhlbiA9IHNlbGYudGhlbjtcbiAgICAgICAgc2VsZi50aGVuID0gbnVsbDsgLy8gdGVtcG9yYXJpbHkgbnVsbCB0aGUgdGhlbigpIG1ldGhvZCB0byBhdm9pZCBhbiBpbmZpbml0ZSBsb29wIChzZWUgaHR0cHM6Ly9naXRodWIuY29tL2dyZWVuc29jay9HU0FQL2lzc3Vlcy8zMjIpXG5cbiAgICAgICAgcHJldlByb20gJiYgcHJldlByb20oKTtcbiAgICAgICAgX2lzRnVuY3Rpb24oZikgJiYgKGYgPSBmKHNlbGYpKSAmJiAoZi50aGVuIHx8IGYgPT09IHNlbGYpICYmIChzZWxmLnRoZW4gPSBfdGhlbik7XG4gICAgICAgIHJlc29sdmUoZik7XG4gICAgICAgIHNlbGYudGhlbiA9IF90aGVuO1xuICAgICAgfTtcblxuICAgICAgaWYgKHNlbGYuX2luaXR0ZWQgJiYgc2VsZi50b3RhbFByb2dyZXNzKCkgPT09IDEgJiYgc2VsZi5fdHMgPj0gMCB8fCAhc2VsZi5fdFRpbWUgJiYgc2VsZi5fdHMgPCAwKSB7XG4gICAgICAgIF9yZXNvbHZlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBzZWxmLl9wcm9tID0gX3Jlc29sdmU7XG4gICAgICB9XG4gICAgfSk7XG4gIH07XG5cbiAgX3Byb3RvLmtpbGwgPSBmdW5jdGlvbiBraWxsKCkge1xuICAgIF9pbnRlcnJ1cHQodGhpcyk7XG4gIH07XG5cbiAgcmV0dXJuIEFuaW1hdGlvbjtcbn0oKTtcblxuX3NldERlZmF1bHRzKEFuaW1hdGlvbi5wcm90b3R5cGUsIHtcbiAgX3RpbWU6IDAsXG4gIF9zdGFydDogMCxcbiAgX2VuZDogMCxcbiAgX3RUaW1lOiAwLFxuICBfdER1cjogMCxcbiAgX2RpcnR5OiAwLFxuICBfcmVwZWF0OiAwLFxuICBfeW95bzogZmFsc2UsXG4gIHBhcmVudDogbnVsbCxcbiAgX2luaXR0ZWQ6IGZhbHNlLFxuICBfckRlbGF5OiAwLFxuICBfdHM6IDEsXG4gIF9kcDogMCxcbiAgcmF0aW86IDAsXG4gIF96VGltZTogLV90aW55TnVtLFxuICBfcHJvbTogMCxcbiAgX3BzOiBmYWxzZSxcbiAgX3J0czogMVxufSk7XG4vKlxuICogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICogVElNRUxJTkVcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiAqL1xuXG5cbmV4cG9ydCB2YXIgVGltZWxpbmUgPSAvKiNfX1BVUkVfXyovZnVuY3Rpb24gKF9BbmltYXRpb24pIHtcbiAgX2luaGVyaXRzTG9vc2UoVGltZWxpbmUsIF9BbmltYXRpb24pO1xuXG4gIGZ1bmN0aW9uIFRpbWVsaW5lKHZhcnMsIHBvc2l0aW9uKSB7XG4gICAgdmFyIF90aGlzO1xuXG4gICAgaWYgKHZhcnMgPT09IHZvaWQgMCkge1xuICAgICAgdmFycyA9IHt9O1xuICAgIH1cblxuICAgIF90aGlzID0gX0FuaW1hdGlvbi5jYWxsKHRoaXMsIHZhcnMpIHx8IHRoaXM7XG4gICAgX3RoaXMubGFiZWxzID0ge307XG4gICAgX3RoaXMuc21vb3RoQ2hpbGRUaW1pbmcgPSAhIXZhcnMuc21vb3RoQ2hpbGRUaW1pbmc7XG4gICAgX3RoaXMuYXV0b1JlbW92ZUNoaWxkcmVuID0gISF2YXJzLmF1dG9SZW1vdmVDaGlsZHJlbjtcbiAgICBfdGhpcy5fc29ydCA9IF9pc05vdEZhbHNlKHZhcnMuc29ydENoaWxkcmVuKTtcbiAgICBfZ2xvYmFsVGltZWxpbmUgJiYgX2FkZFRvVGltZWxpbmUodmFycy5wYXJlbnQgfHwgX2dsb2JhbFRpbWVsaW5lLCBfYXNzZXJ0VGhpc0luaXRpYWxpemVkKF90aGlzKSwgcG9zaXRpb24pO1xuICAgIHZhcnMucmV2ZXJzZWQgJiYgX3RoaXMucmV2ZXJzZSgpO1xuICAgIHZhcnMucGF1c2VkICYmIF90aGlzLnBhdXNlZCh0cnVlKTtcbiAgICB2YXJzLnNjcm9sbFRyaWdnZXIgJiYgX3Njcm9sbFRyaWdnZXIoX2Fzc2VydFRoaXNJbml0aWFsaXplZChfdGhpcyksIHZhcnMuc2Nyb2xsVHJpZ2dlcik7XG4gICAgcmV0dXJuIF90aGlzO1xuICB9XG5cbiAgdmFyIF9wcm90bzIgPSBUaW1lbGluZS5wcm90b3R5cGU7XG5cbiAgX3Byb3RvMi50byA9IGZ1bmN0aW9uIHRvKHRhcmdldHMsIHZhcnMsIHBvc2l0aW9uKSB7XG4gICAgX2NyZWF0ZVR3ZWVuVHlwZSgwLCBhcmd1bWVudHMsIHRoaXMpO1xuXG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvMi5mcm9tID0gZnVuY3Rpb24gZnJvbSh0YXJnZXRzLCB2YXJzLCBwb3NpdGlvbikge1xuICAgIF9jcmVhdGVUd2VlblR5cGUoMSwgYXJndW1lbnRzLCB0aGlzKTtcblxuICAgIHJldHVybiB0aGlzO1xuICB9O1xuXG4gIF9wcm90bzIuZnJvbVRvID0gZnVuY3Rpb24gZnJvbVRvKHRhcmdldHMsIGZyb21WYXJzLCB0b1ZhcnMsIHBvc2l0aW9uKSB7XG4gICAgX2NyZWF0ZVR3ZWVuVHlwZSgyLCBhcmd1bWVudHMsIHRoaXMpO1xuXG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvMi5zZXQgPSBmdW5jdGlvbiBzZXQodGFyZ2V0cywgdmFycywgcG9zaXRpb24pIHtcbiAgICB2YXJzLmR1cmF0aW9uID0gMDtcbiAgICB2YXJzLnBhcmVudCA9IHRoaXM7XG4gICAgX2luaGVyaXREZWZhdWx0cyh2YXJzKS5yZXBlYXREZWxheSB8fCAodmFycy5yZXBlYXQgPSAwKTtcbiAgICB2YXJzLmltbWVkaWF0ZVJlbmRlciA9ICEhdmFycy5pbW1lZGlhdGVSZW5kZXI7XG4gICAgbmV3IFR3ZWVuKHRhcmdldHMsIHZhcnMsIF9wYXJzZVBvc2l0aW9uKHRoaXMsIHBvc2l0aW9uKSwgMSk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvMi5jYWxsID0gZnVuY3Rpb24gY2FsbChjYWxsYmFjaywgcGFyYW1zLCBwb3NpdGlvbikge1xuICAgIHJldHVybiBfYWRkVG9UaW1lbGluZSh0aGlzLCBUd2Vlbi5kZWxheWVkQ2FsbCgwLCBjYWxsYmFjaywgcGFyYW1zKSwgcG9zaXRpb24pO1xuICB9IC8vT05MWSBmb3IgYmFja3dhcmQgY29tcGF0aWJpbGl0eSEgTWF5YmUgZGVsZXRlP1xuICA7XG5cbiAgX3Byb3RvMi5zdGFnZ2VyVG8gPSBmdW5jdGlvbiBzdGFnZ2VyVG8odGFyZ2V0cywgZHVyYXRpb24sIHZhcnMsIHN0YWdnZXIsIHBvc2l0aW9uLCBvbkNvbXBsZXRlQWxsLCBvbkNvbXBsZXRlQWxsUGFyYW1zKSB7XG4gICAgdmFycy5kdXJhdGlvbiA9IGR1cmF0aW9uO1xuICAgIHZhcnMuc3RhZ2dlciA9IHZhcnMuc3RhZ2dlciB8fCBzdGFnZ2VyO1xuICAgIHZhcnMub25Db21wbGV0ZSA9IG9uQ29tcGxldGVBbGw7XG4gICAgdmFycy5vbkNvbXBsZXRlUGFyYW1zID0gb25Db21wbGV0ZUFsbFBhcmFtcztcbiAgICB2YXJzLnBhcmVudCA9IHRoaXM7XG4gICAgbmV3IFR3ZWVuKHRhcmdldHMsIHZhcnMsIF9wYXJzZVBvc2l0aW9uKHRoaXMsIHBvc2l0aW9uKSk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvMi5zdGFnZ2VyRnJvbSA9IGZ1bmN0aW9uIHN0YWdnZXJGcm9tKHRhcmdldHMsIGR1cmF0aW9uLCB2YXJzLCBzdGFnZ2VyLCBwb3NpdGlvbiwgb25Db21wbGV0ZUFsbCwgb25Db21wbGV0ZUFsbFBhcmFtcykge1xuICAgIHZhcnMucnVuQmFja3dhcmRzID0gMTtcbiAgICBfaW5oZXJpdERlZmF1bHRzKHZhcnMpLmltbWVkaWF0ZVJlbmRlciA9IF9pc05vdEZhbHNlKHZhcnMuaW1tZWRpYXRlUmVuZGVyKTtcbiAgICByZXR1cm4gdGhpcy5zdGFnZ2VyVG8odGFyZ2V0cywgZHVyYXRpb24sIHZhcnMsIHN0YWdnZXIsIHBvc2l0aW9uLCBvbkNvbXBsZXRlQWxsLCBvbkNvbXBsZXRlQWxsUGFyYW1zKTtcbiAgfTtcblxuICBfcHJvdG8yLnN0YWdnZXJGcm9tVG8gPSBmdW5jdGlvbiBzdGFnZ2VyRnJvbVRvKHRhcmdldHMsIGR1cmF0aW9uLCBmcm9tVmFycywgdG9WYXJzLCBzdGFnZ2VyLCBwb3NpdGlvbiwgb25Db21wbGV0ZUFsbCwgb25Db21wbGV0ZUFsbFBhcmFtcykge1xuICAgIHRvVmFycy5zdGFydEF0ID0gZnJvbVZhcnM7XG4gICAgX2luaGVyaXREZWZhdWx0cyh0b1ZhcnMpLmltbWVkaWF0ZVJlbmRlciA9IF9pc05vdEZhbHNlKHRvVmFycy5pbW1lZGlhdGVSZW5kZXIpO1xuICAgIHJldHVybiB0aGlzLnN0YWdnZXJUbyh0YXJnZXRzLCBkdXJhdGlvbiwgdG9WYXJzLCBzdGFnZ2VyLCBwb3NpdGlvbiwgb25Db21wbGV0ZUFsbCwgb25Db21wbGV0ZUFsbFBhcmFtcyk7XG4gIH07XG5cbiAgX3Byb3RvMi5yZW5kZXIgPSBmdW5jdGlvbiByZW5kZXIodG90YWxUaW1lLCBzdXBwcmVzc0V2ZW50cywgZm9yY2UpIHtcbiAgICB2YXIgcHJldlRpbWUgPSB0aGlzLl90aW1lLFxuICAgICAgICB0RHVyID0gdGhpcy5fZGlydHkgPyB0aGlzLnRvdGFsRHVyYXRpb24oKSA6IHRoaXMuX3REdXIsXG4gICAgICAgIGR1ciA9IHRoaXMuX2R1cixcbiAgICAgICAgdFRpbWUgPSB0b3RhbFRpbWUgPD0gMCA/IDAgOiBfcm91bmRQcmVjaXNlKHRvdGFsVGltZSksXG4gICAgICAgIC8vIGlmIGEgcGF1c2VkIHRpbWVsaW5lIGlzIHJlc3VtZWQgKG9yIGl0cyBfc3RhcnQgaXMgdXBkYXRlZCBmb3IgYW5vdGhlciByZWFzb24uLi53aGljaCByb3VuZHMgaXQpLCB0aGF0IGNvdWxkIHJlc3VsdCBpbiB0aGUgcGxheWhlYWQgc2hpZnRpbmcgYSAqKnRpbnkqKiBhbW91bnQgYW5kIGEgemVyby1kdXJhdGlvbiBjaGlsZCBhdCB0aGF0IHNwb3QgbWF5IGdldCByZW5kZXJlZCBhdCBhIGRpZmZlcmVudCByYXRpbywgbGlrZSBpdHMgdG90YWxUaW1lIGluIHJlbmRlcigpIG1heSBiZSAxZS0xNyBpbnN0ZWFkIG9mIDAsIGZvciBleGFtcGxlLlxuICAgIGNyb3NzaW5nU3RhcnQgPSB0aGlzLl96VGltZSA8IDAgIT09IHRvdGFsVGltZSA8IDAgJiYgKHRoaXMuX2luaXR0ZWQgfHwgIWR1ciksXG4gICAgICAgIHRpbWUsXG4gICAgICAgIGNoaWxkLFxuICAgICAgICBuZXh0LFxuICAgICAgICBpdGVyYXRpb24sXG4gICAgICAgIGN5Y2xlRHVyYXRpb24sXG4gICAgICAgIHByZXZQYXVzZWQsXG4gICAgICAgIHBhdXNlVHdlZW4sXG4gICAgICAgIHRpbWVTY2FsZSxcbiAgICAgICAgcHJldlN0YXJ0LFxuICAgICAgICBwcmV2SXRlcmF0aW9uLFxuICAgICAgICB5b3lvLFxuICAgICAgICBpc1lveW87XG4gICAgdGhpcyAhPT0gX2dsb2JhbFRpbWVsaW5lICYmIHRUaW1lID4gdER1ciAmJiB0b3RhbFRpbWUgPj0gMCAmJiAodFRpbWUgPSB0RHVyKTtcblxuICAgIGlmICh0VGltZSAhPT0gdGhpcy5fdFRpbWUgfHwgZm9yY2UgfHwgY3Jvc3NpbmdTdGFydCkge1xuICAgICAgaWYgKHByZXZUaW1lICE9PSB0aGlzLl90aW1lICYmIGR1cikge1xuICAgICAgICAvL2lmIHRvdGFsRHVyYXRpb24oKSBmaW5kcyBhIGNoaWxkIHdpdGggYSBuZWdhdGl2ZSBzdGFydFRpbWUgYW5kIHNtb290aENoaWxkVGltaW5nIGlzIHRydWUsIHRoaW5ncyBnZXQgc2hpZnRlZCBhcm91bmQgaW50ZXJuYWxseSBzbyB3ZSBuZWVkIHRvIGFkanVzdCB0aGUgdGltZSBhY2NvcmRpbmdseS4gRm9yIGV4YW1wbGUsIGlmIGEgdHdlZW4gc3RhcnRzIGF0IC0zMCB3ZSBtdXN0IHNoaWZ0IEVWRVJZVEhJTkcgZm9yd2FyZCAzMCBzZWNvbmRzIGFuZCBtb3ZlIHRoaXMgdGltZWxpbmUncyBzdGFydFRpbWUgYmFja3dhcmQgYnkgMzAgc2Vjb25kcyBzbyB0aGF0IHRoaW5ncyBhbGlnbiB3aXRoIHRoZSBwbGF5aGVhZCAobm8ganVtcCkuXG4gICAgICAgIHRUaW1lICs9IHRoaXMuX3RpbWUgLSBwcmV2VGltZTtcbiAgICAgICAgdG90YWxUaW1lICs9IHRoaXMuX3RpbWUgLSBwcmV2VGltZTtcbiAgICAgIH1cblxuICAgICAgdGltZSA9IHRUaW1lO1xuICAgICAgcHJldlN0YXJ0ID0gdGhpcy5fc3RhcnQ7XG4gICAgICB0aW1lU2NhbGUgPSB0aGlzLl90cztcbiAgICAgIHByZXZQYXVzZWQgPSAhdGltZVNjYWxlO1xuXG4gICAgICBpZiAoY3Jvc3NpbmdTdGFydCkge1xuICAgICAgICBkdXIgfHwgKHByZXZUaW1lID0gdGhpcy5felRpbWUpOyAvL3doZW4gdGhlIHBsYXloZWFkIGFycml2ZXMgYXQgRVhBQ1RMWSB0aW1lIDAgKHJpZ2h0IG9uIHRvcCkgb2YgYSB6ZXJvLWR1cmF0aW9uIHRpbWVsaW5lLCB3ZSBuZWVkIHRvIGRpc2Nlcm4gaWYgZXZlbnRzIGFyZSBzdXBwcmVzc2VkIHNvIHRoYXQgd2hlbiB0aGUgcGxheWhlYWQgbW92ZXMgYWdhaW4gKG5leHQgdGltZSksIGl0J2xsIHRyaWdnZXIgdGhlIGNhbGxiYWNrLiBJZiBldmVudHMgYXJlIE5PVCBzdXBwcmVzc2VkLCBvYnZpb3VzbHkgdGhlIGNhbGxiYWNrIHdvdWxkIGJlIHRyaWdnZXJlZCBpbiB0aGlzIHJlbmRlci4gQmFzaWNhbGx5LCB0aGUgY2FsbGJhY2sgc2hvdWxkIGZpcmUgZWl0aGVyIHdoZW4gdGhlIHBsYXloZWFkIEFSUklWRVMgb3IgTEVBVkVTIHRoaXMgZXhhY3Qgc3BvdCwgbm90IGJvdGguIEltYWdpbmUgZG9pbmcgYSB0aW1lbGluZS5zZWVrKDApIGFuZCB0aGVyZSdzIGEgY2FsbGJhY2sgdGhhdCBzaXRzIGF0IDAuIFNpbmNlIGV2ZW50cyBhcmUgc3VwcHJlc3NlZCBvbiB0aGF0IHNlZWsoKSBieSBkZWZhdWx0LCBub3RoaW5nIHdpbGwgZmlyZSwgYnV0IHdoZW4gdGhlIHBsYXloZWFkIG1vdmVzIG9mZiBvZiB0aGF0IHBvc2l0aW9uLCB0aGUgY2FsbGJhY2sgc2hvdWxkIGZpcmUuIFRoaXMgYmVoYXZpb3IgaXMgd2hhdCBwZW9wbGUgaW50dWl0aXZlbHkgZXhwZWN0LlxuXG4gICAgICAgICh0b3RhbFRpbWUgfHwgIXN1cHByZXNzRXZlbnRzKSAmJiAodGhpcy5felRpbWUgPSB0b3RhbFRpbWUpO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5fcmVwZWF0KSB7XG4gICAgICAgIC8vYWRqdXN0IHRoZSB0aW1lIGZvciByZXBlYXRzIGFuZCB5b3lvc1xuICAgICAgICB5b3lvID0gdGhpcy5feW95bztcbiAgICAgICAgY3ljbGVEdXJhdGlvbiA9IGR1ciArIHRoaXMuX3JEZWxheTtcblxuICAgICAgICBpZiAodGhpcy5fcmVwZWF0IDwgLTEgJiYgdG90YWxUaW1lIDwgMCkge1xuICAgICAgICAgIHJldHVybiB0aGlzLnRvdGFsVGltZShjeWNsZUR1cmF0aW9uICogMTAwICsgdG90YWxUaW1lLCBzdXBwcmVzc0V2ZW50cywgZm9yY2UpO1xuICAgICAgICB9XG5cbiAgICAgICAgdGltZSA9IF9yb3VuZFByZWNpc2UodFRpbWUgJSBjeWNsZUR1cmF0aW9uKTsgLy9yb3VuZCB0byBhdm9pZCBmbG9hdGluZyBwb2ludCBlcnJvcnMuICg0ICUgMC44IHNob3VsZCBiZSAwIGJ1dCBzb21lIGJyb3dzZXJzIHJlcG9ydCBpdCBhcyAwLjc5OTk5OTk5ISlcblxuICAgICAgICBpZiAodFRpbWUgPT09IHREdXIpIHtcbiAgICAgICAgICAvLyB0aGUgdER1ciA9PT0gdFRpbWUgaXMgZm9yIGVkZ2UgY2FzZXMgd2hlcmUgdGhlcmUncyBhIGxlbmd0aHkgZGVjaW1hbCBvbiB0aGUgZHVyYXRpb24gYW5kIGl0IG1heSByZWFjaCB0aGUgdmVyeSBlbmQgYnV0IHRoZSB0aW1lIGlzIHJlbmRlcmVkIGFzIG5vdC1xdWl0ZS10aGVyZSAocmVtZW1iZXIsIHREdXIgaXMgcm91bmRlZCB0byA0IGRlY2ltYWxzIHdoZXJlYXMgZHVyIGlzbid0KVxuICAgICAgICAgIGl0ZXJhdGlvbiA9IHRoaXMuX3JlcGVhdDtcbiAgICAgICAgICB0aW1lID0gZHVyO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHByZXZJdGVyYXRpb24gPSBfcm91bmRQcmVjaXNlKHRUaW1lIC8gY3ljbGVEdXJhdGlvbik7IC8vIGZ1bGwgZGVjaW1hbCB2ZXJzaW9uIG9mIGl0ZXJhdGlvbnMsIG5vdCB0aGUgcHJldmlvdXMgaXRlcmF0aW9uICh3ZSdyZSByZXVzaW5nIHByZXZJdGVyYXRpb24gdmFyaWFibGUgZm9yIGVmZmljaWVuY3kpXG5cbiAgICAgICAgICBpdGVyYXRpb24gPSB+fnByZXZJdGVyYXRpb247XG5cbiAgICAgICAgICBpZiAoaXRlcmF0aW9uICYmIGl0ZXJhdGlvbiA9PT0gcHJldkl0ZXJhdGlvbikge1xuICAgICAgICAgICAgdGltZSA9IGR1cjtcbiAgICAgICAgICAgIGl0ZXJhdGlvbi0tO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHRpbWUgPiBkdXIgJiYgKHRpbWUgPSBkdXIpO1xuICAgICAgICB9XG5cbiAgICAgICAgcHJldkl0ZXJhdGlvbiA9IF9hbmltYXRpb25DeWNsZSh0aGlzLl90VGltZSwgY3ljbGVEdXJhdGlvbik7XG4gICAgICAgICFwcmV2VGltZSAmJiB0aGlzLl90VGltZSAmJiBwcmV2SXRlcmF0aW9uICE9PSBpdGVyYXRpb24gJiYgdGhpcy5fdFRpbWUgLSBwcmV2SXRlcmF0aW9uICogY3ljbGVEdXJhdGlvbiAtIHRoaXMuX2R1ciA8PSAwICYmIChwcmV2SXRlcmF0aW9uID0gaXRlcmF0aW9uKTsgLy8gZWRnZSBjYXNlIC0gaWYgc29tZW9uZSBkb2VzIGFkZFBhdXNlKCkgYXQgdGhlIHZlcnkgYmVnaW5uaW5nIG9mIGEgcmVwZWF0aW5nIHRpbWVsaW5lLCB0aGF0IHBhdXNlIGlzIHRlY2huaWNhbGx5IGF0IHRoZSBzYW1lIHNwb3QgYXMgdGhlIGVuZCB3aGljaCBjYXVzZXMgdGhpcy5fdGltZSB0byBnZXQgc2V0IHRvIDAgd2hlbiB0aGUgdG90YWxUaW1lIHdvdWxkIG5vcm1hbGx5IHBsYWNlIHRoZSBwbGF5aGVhZCBhdCB0aGUgZW5kLiBTZWUgaHR0cHM6Ly9nc2FwLmNvbS9mb3J1bXMvdG9waWMvMjM4MjMtY2xvc2luZy1uYXYtYW5pbWF0aW9uLW5vdC13b3JraW5nLW9uLWllLWFuZC1pcGhvbmUtNi1tYXliZS1vdGhlci1vbGRlci1icm93c2VyLz90YWI9Y29tbWVudHMjY29tbWVudC0xMTMwMDUgYWxzbywgdGhpcy5fdFRpbWUgLSBwcmV2SXRlcmF0aW9uICogY3ljbGVEdXJhdGlvbiAtIHRoaXMuX2R1ciA8PSAwIGp1c3QgY2hlY2tzIHRvIG1ha2Ugc3VyZSBpdCB3YXNuJ3QgcHJldmlvdXNseSBpbiB0aGUgXCJyZXBlYXREZWxheVwiIHBvcnRpb25cblxuICAgICAgICBpZiAoeW95byAmJiBpdGVyYXRpb24gJiAxKSB7XG4gICAgICAgICAgdGltZSA9IGR1ciAtIHRpbWU7XG4gICAgICAgICAgaXNZb3lvID0gMTtcbiAgICAgICAgfVxuICAgICAgICAvKlxuICAgICAgICBtYWtlIHN1cmUgY2hpbGRyZW4gYXQgdGhlIGVuZC9iZWdpbm5pbmcgb2YgdGhlIHRpbWVsaW5lIGFyZSByZW5kZXJlZCBwcm9wZXJseS4gSWYsIGZvciBleGFtcGxlLFxuICAgICAgICBhIDMtc2Vjb25kIGxvbmcgdGltZWxpbmUgcmVuZGVyZWQgYXQgMi45IHNlY29uZHMgcHJldmlvdXNseSwgYW5kIG5vdyByZW5kZXJzIGF0IDMuMiBzZWNvbmRzICh3aGljaFxuICAgICAgICB3b3VsZCBnZXQgdHJhbnNsYXRlZCB0byAyLjggc2Vjb25kcyBpZiB0aGUgdGltZWxpbmUgeW95b3Mgb3IgMC4yIHNlY29uZHMgaWYgaXQganVzdCByZXBlYXRzKSwgdGhlcmVcbiAgICAgICAgY291bGQgYmUgYSBjYWxsYmFjayBvciBhIHNob3J0IHR3ZWVuIHRoYXQncyBhdCAyLjk1IG9yIDMgc2Vjb25kcyBpbiB3aGljaCB3b3VsZG4ndCByZW5kZXIuIFNvXG4gICAgICAgIHdlIG5lZWQgdG8gcHVzaCB0aGUgdGltZWxpbmUgdG8gdGhlIGVuZCAoYW5kL29yIGJlZ2lubmluZyBkZXBlbmRpbmcgb24gaXRzIHlveW8gdmFsdWUpLiBBbHNvIHdlIG11c3RcbiAgICAgICAgZW5zdXJlIHRoYXQgemVyby1kdXJhdGlvbiB0d2VlbnMgYXQgdGhlIHZlcnkgYmVnaW5uaW5nIG9yIGVuZCBvZiB0aGUgVGltZWxpbmUgd29yay5cbiAgICAgICAgKi9cblxuXG4gICAgICAgIGlmIChpdGVyYXRpb24gIT09IHByZXZJdGVyYXRpb24gJiYgIXRoaXMuX2xvY2spIHtcbiAgICAgICAgICB2YXIgcmV3aW5kaW5nID0geW95byAmJiBwcmV2SXRlcmF0aW9uICYgMSxcbiAgICAgICAgICAgICAgZG9lc1dyYXAgPSByZXdpbmRpbmcgPT09ICh5b3lvICYmIGl0ZXJhdGlvbiAmIDEpO1xuICAgICAgICAgIGl0ZXJhdGlvbiA8IHByZXZJdGVyYXRpb24gJiYgKHJld2luZGluZyA9ICFyZXdpbmRpbmcpO1xuICAgICAgICAgIHByZXZUaW1lID0gcmV3aW5kaW5nID8gMCA6IHRUaW1lICUgZHVyID8gZHVyIDogdFRpbWU7IC8vIGlmIHRoZSBwbGF5aGVhZCBpcyBsYW5kaW5nIGV4YWN0bHkgYXQgdGhlIGVuZCBvZiBhbiBpdGVyYXRpb24sIHVzZSB0aGF0IHRvdGFsVGltZSByYXRoZXIgdGhhbiBvbmx5IHRoZSBkdXJhdGlvbiwgb3RoZXJ3aXNlIGl0J2xsIHNraXAgdGhlIDJuZCByZW5kZXIgc2luY2UgaXQncyBlZmZlY3RpdmVseSBhdCB0aGUgc2FtZSB0aW1lLlxuXG4gICAgICAgICAgdGhpcy5fbG9jayA9IDE7XG4gICAgICAgICAgdGhpcy5yZW5kZXIocHJldlRpbWUgfHwgKGlzWW95byA/IDAgOiBfcm91bmRQcmVjaXNlKGl0ZXJhdGlvbiAqIGN5Y2xlRHVyYXRpb24pKSwgc3VwcHJlc3NFdmVudHMsICFkdXIpLl9sb2NrID0gMDtcbiAgICAgICAgICB0aGlzLl90VGltZSA9IHRUaW1lOyAvLyBpZiBhIHVzZXIgZ2V0cyB0aGUgaXRlcmF0aW9uKCkgaW5zaWRlIHRoZSBvblJlcGVhdCwgZm9yIGV4YW1wbGUsIGl0IHNob3VsZCBiZSBhY2N1cmF0ZS5cblxuICAgICAgICAgICFzdXBwcmVzc0V2ZW50cyAmJiB0aGlzLnBhcmVudCAmJiBfY2FsbGJhY2sodGhpcywgXCJvblJlcGVhdFwiKTtcblxuICAgICAgICAgIGlmICh0aGlzLnZhcnMucmVwZWF0UmVmcmVzaCAmJiAhaXNZb3lvKSB7XG4gICAgICAgICAgICB0aGlzLmludmFsaWRhdGUoKS5fbG9jayA9IDE7XG4gICAgICAgICAgICBwcmV2SXRlcmF0aW9uID0gaXRlcmF0aW9uOyAvLyBvdGhlcndpc2UsIHRoZSBvblN0YXJ0KCkgbWF5IGZpcmUgb24gdGhlIDJuZCBpdGVyYXRpb24uXG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKHByZXZUaW1lICYmIHByZXZUaW1lICE9PSB0aGlzLl90aW1lIHx8IHByZXZQYXVzZWQgIT09ICF0aGlzLl90cyB8fCB0aGlzLnZhcnMub25SZXBlYXQgJiYgIXRoaXMucGFyZW50ICYmICF0aGlzLl9hY3QpIHtcbiAgICAgICAgICAgIC8vIGlmIHByZXZUaW1lIGlzIDAgYW5kIHdlIHJlbmRlciBhdCB0aGUgdmVyeSBlbmQsIF90aW1lIHdpbGwgYmUgdGhlIGVuZCwgdGh1cyB3b24ndCBtYXRjaC4gU28gaW4gdGhpcyBlZGdlIGNhc2UsIHByZXZUaW1lIHdvbid0IG1hdGNoIF90aW1lIGJ1dCB0aGF0J3Mgb2theS4gSWYgaXQgZ2V0cyBraWxsZWQgaW4gdGhlIG9uUmVwZWF0LCBlamVjdCBhcyB3ZWxsLlxuICAgICAgICAgICAgcmV0dXJuIHRoaXM7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgZHVyID0gdGhpcy5fZHVyOyAvLyBpbiBjYXNlIHRoZSBkdXJhdGlvbiBjaGFuZ2VkIGluIHRoZSBvblJlcGVhdFxuXG4gICAgICAgICAgdER1ciA9IHRoaXMuX3REdXI7XG5cbiAgICAgICAgICBpZiAoZG9lc1dyYXApIHtcbiAgICAgICAgICAgIHRoaXMuX2xvY2sgPSAyO1xuICAgICAgICAgICAgcHJldlRpbWUgPSByZXdpbmRpbmcgPyBkdXIgOiAtMC4wMDAxO1xuICAgICAgICAgICAgdGhpcy5yZW5kZXIocHJldlRpbWUsIHRydWUpO1xuICAgICAgICAgICAgdGhpcy52YXJzLnJlcGVhdFJlZnJlc2ggJiYgIWlzWW95byAmJiB0aGlzLmludmFsaWRhdGUoKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICB0aGlzLl9sb2NrID0gMDtcblxuICAgICAgICAgIGlmICghdGhpcy5fdHMgJiYgIXByZXZQYXVzZWQpIHtcbiAgICAgICAgICAgIHJldHVybiB0aGlzO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5faGFzUGF1c2UgJiYgIXRoaXMuX2ZvcmNpbmcgJiYgdGhpcy5fbG9jayA8IDIpIHtcbiAgICAgICAgcGF1c2VUd2VlbiA9IF9maW5kTmV4dFBhdXNlVHdlZW4odGhpcywgX3JvdW5kUHJlY2lzZShwcmV2VGltZSksIF9yb3VuZFByZWNpc2UodGltZSkpO1xuXG4gICAgICAgIGlmIChwYXVzZVR3ZWVuKSB7XG4gICAgICAgICAgdFRpbWUgLT0gdGltZSAtICh0aW1lID0gcGF1c2VUd2Vlbi5fc3RhcnQpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHRoaXMuX3RUaW1lID0gdFRpbWU7XG4gICAgICB0aGlzLl90aW1lID0gdGltZTtcbiAgICAgIHRoaXMuX2FjdCA9ICEhdGltZVNjYWxlOyAvLyBhcyBsb25nIGFzIGl0J3Mgbm90IHBhdXNlZCwgZm9yY2UgaXQgdG8gYmUgYWN0aXZlIHNvIHRoYXQgaWYgdGhlIHVzZXIgcmVuZGVycyBpbmRlcGVuZGVudCBvZiB0aGUgcGFyZW50IHRpbWVsaW5lLCBpdCdsbCBiZSBmb3JjZWQgdG8gcmUtcmVuZGVyIG9uIHRoZSBuZXh0IHRpY2suXG5cbiAgICAgIGlmICghdGhpcy5faW5pdHRlZCkge1xuICAgICAgICB0aGlzLl9vblVwZGF0ZSA9IHRoaXMudmFycy5vblVwZGF0ZTtcbiAgICAgICAgdGhpcy5faW5pdHRlZCA9IDE7XG4gICAgICAgIHRoaXMuX3pUaW1lID0gdG90YWxUaW1lO1xuICAgICAgICBwcmV2VGltZSA9IDA7IC8vIHVwb24gaW5pdCwgdGhlIHBsYXloZWFkIHNob3VsZCBhbHdheXMgZ28gZm9yd2FyZDsgc29tZW9uZSBjb3VsZCBpbnZhbGlkYXRlKCkgYSBjb21wbGV0ZWQgdGltZWxpbmUgYW5kIHRoZW4gaWYgdGhleSByZXN0YXJ0KCksIHRoYXQgd291bGQgbWFrZSBjaGlsZCB0d2VlbnMgcmVuZGVyIGluIHJldmVyc2Ugb3JkZXIgd2hpY2ggY291bGQgbG9jayBpbiB0aGUgd3Jvbmcgc3RhcnRpbmcgdmFsdWVzIGlmIHRoZXkgYnVpbGQgb24gZWFjaCBvdGhlciwgbGlrZSB0bC50byhvYmosIHt4OiAxMDB9KS50byhvYmosIHt4OiAwfSkuXG4gICAgICB9XG5cbiAgICAgIGlmICghcHJldlRpbWUgJiYgdFRpbWUgJiYgZHVyICYmICFzdXBwcmVzc0V2ZW50cyAmJiAhcHJldkl0ZXJhdGlvbikge1xuICAgICAgICBfY2FsbGJhY2sodGhpcywgXCJvblN0YXJ0XCIpO1xuXG4gICAgICAgIGlmICh0aGlzLl90VGltZSAhPT0gdFRpbWUpIHtcbiAgICAgICAgICAvLyBpbiBjYXNlIHRoZSBvblN0YXJ0IHRyaWdnZXJlZCBhIHJlbmRlciBhdCBhIGRpZmZlcmVudCBzcG90LCBlamVjdC4gTGlrZSBpZiBzb21lb25lIGRpZCBhbmltYXRpb24ucGF1c2UoMC41KSBvciBzb21ldGhpbmcgaW5zaWRlIHRoZSBvblN0YXJ0LlxuICAgICAgICAgIHJldHVybiB0aGlzO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICh0aW1lID49IHByZXZUaW1lICYmIHRvdGFsVGltZSA+PSAwKSB7XG4gICAgICAgIGNoaWxkID0gdGhpcy5fZmlyc3Q7XG5cbiAgICAgICAgd2hpbGUgKGNoaWxkKSB7XG4gICAgICAgICAgbmV4dCA9IGNoaWxkLl9uZXh0O1xuXG4gICAgICAgICAgaWYgKChjaGlsZC5fYWN0IHx8IHRpbWUgPj0gY2hpbGQuX3N0YXJ0KSAmJiBjaGlsZC5fdHMgJiYgcGF1c2VUd2VlbiAhPT0gY2hpbGQpIHtcbiAgICAgICAgICAgIGlmIChjaGlsZC5wYXJlbnQgIT09IHRoaXMpIHtcbiAgICAgICAgICAgICAgLy8gYW4gZXh0cmVtZSBlZGdlIGNhc2UgLSB0aGUgY2hpbGQncyByZW5kZXIgY291bGQgZG8gc29tZXRoaW5nIGxpa2Uga2lsbCgpIHRoZSBcIm5leHRcIiBvbmUgaW4gdGhlIGxpbmtlZCBsaXN0LCBvciByZXBhcmVudCBpdC4gSW4gdGhhdCBjYXNlIHdlIG11c3QgcmUtaW5pdGlhdGUgdGhlIHdob2xlIHJlbmRlciB0byBiZSBzYWZlLlxuICAgICAgICAgICAgICByZXR1cm4gdGhpcy5yZW5kZXIodG90YWxUaW1lLCBzdXBwcmVzc0V2ZW50cywgZm9yY2UpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBjaGlsZC5yZW5kZXIoY2hpbGQuX3RzID4gMCA/ICh0aW1lIC0gY2hpbGQuX3N0YXJ0KSAqIGNoaWxkLl90cyA6IChjaGlsZC5fZGlydHkgPyBjaGlsZC50b3RhbER1cmF0aW9uKCkgOiBjaGlsZC5fdER1cikgKyAodGltZSAtIGNoaWxkLl9zdGFydCkgKiBjaGlsZC5fdHMsIHN1cHByZXNzRXZlbnRzLCBmb3JjZSk7XG5cbiAgICAgICAgICAgIGlmICh0aW1lICE9PSB0aGlzLl90aW1lIHx8ICF0aGlzLl90cyAmJiAhcHJldlBhdXNlZCkge1xuICAgICAgICAgICAgICAvL2luIGNhc2UgYSB0d2VlbiBwYXVzZXMgb3Igc2Vla3MgdGhlIHRpbWVsaW5lIHdoZW4gcmVuZGVyaW5nLCBsaWtlIGluc2lkZSBvZiBhbiBvblVwZGF0ZS9vbkNvbXBsZXRlXG4gICAgICAgICAgICAgIHBhdXNlVHdlZW4gPSAwO1xuICAgICAgICAgICAgICBuZXh0ICYmICh0VGltZSArPSB0aGlzLl96VGltZSA9IC1fdGlueU51bSk7IC8vIGl0IGRpZG4ndCBmaW5pc2ggcmVuZGVyaW5nLCBzbyBmbGFnIHpUaW1lIGFzIG5lZ2F0aXZlIHNvIHRoYXQgdGhlIG5leHQgdGltZSByZW5kZXIoKSBpcyBjYWxsZWQgaXQnbGwgYmUgZm9yY2VkICh0byByZW5kZXIgYW55IHJlbWFpbmluZyBjaGlsZHJlbilcblxuICAgICAgICAgICAgICBicmVhaztcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG5cbiAgICAgICAgICBjaGlsZCA9IG5leHQ7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNoaWxkID0gdGhpcy5fbGFzdDtcbiAgICAgICAgdmFyIGFkanVzdGVkVGltZSA9IHRvdGFsVGltZSA8IDAgPyB0b3RhbFRpbWUgOiB0aW1lOyAvL3doZW4gdGhlIHBsYXloZWFkIGdvZXMgYmFja3dhcmQgYmV5b25kIHRoZSBzdGFydCBvZiB0aGlzIHRpbWVsaW5lLCB3ZSBtdXN0IHBhc3MgdGhhdCBpbmZvcm1hdGlvbiBkb3duIHRvIHRoZSBjaGlsZCBhbmltYXRpb25zIHNvIHRoYXQgemVyby1kdXJhdGlvbiB0d2VlbnMga25vdyB3aGV0aGVyIHRvIHJlbmRlciB0aGVpciBzdGFydGluZyBvciBlbmRpbmcgdmFsdWVzLlxuXG4gICAgICAgIHdoaWxlIChjaGlsZCkge1xuICAgICAgICAgIG5leHQgPSBjaGlsZC5fcHJldjtcblxuICAgICAgICAgIGlmICgoY2hpbGQuX2FjdCB8fCBhZGp1c3RlZFRpbWUgPD0gY2hpbGQuX2VuZCkgJiYgY2hpbGQuX3RzICYmIHBhdXNlVHdlZW4gIT09IGNoaWxkKSB7XG4gICAgICAgICAgICBpZiAoY2hpbGQucGFyZW50ICE9PSB0aGlzKSB7XG4gICAgICAgICAgICAgIC8vIGFuIGV4dHJlbWUgZWRnZSBjYXNlIC0gdGhlIGNoaWxkJ3MgcmVuZGVyIGNvdWxkIGRvIHNvbWV0aGluZyBsaWtlIGtpbGwoKSB0aGUgXCJuZXh0XCIgb25lIGluIHRoZSBsaW5rZWQgbGlzdCwgb3IgcmVwYXJlbnQgaXQuIEluIHRoYXQgY2FzZSB3ZSBtdXN0IHJlLWluaXRpYXRlIHRoZSB3aG9sZSByZW5kZXIgdG8gYmUgc2FmZS5cbiAgICAgICAgICAgICAgcmV0dXJuIHRoaXMucmVuZGVyKHRvdGFsVGltZSwgc3VwcHJlc3NFdmVudHMsIGZvcmNlKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY2hpbGQucmVuZGVyKGNoaWxkLl90cyA+IDAgPyAoYWRqdXN0ZWRUaW1lIC0gY2hpbGQuX3N0YXJ0KSAqIGNoaWxkLl90cyA6IChjaGlsZC5fZGlydHkgPyBjaGlsZC50b3RhbER1cmF0aW9uKCkgOiBjaGlsZC5fdER1cikgKyAoYWRqdXN0ZWRUaW1lIC0gY2hpbGQuX3N0YXJ0KSAqIGNoaWxkLl90cywgc3VwcHJlc3NFdmVudHMsIGZvcmNlIHx8IF9yZXZlcnRpbmcgJiYgX2lzUmV2ZXJ0V29ydGh5KGNoaWxkKSk7IC8vIGlmIHJldmVydGluZywgd2Ugc2hvdWxkIGFsd2F5cyBmb3JjZSByZW5kZXJzIG9mIGluaXR0ZWQgdHdlZW5zIChidXQgcmVtZW1iZXIgdGhhdCAuZnJvbVRvKCkgb3IgLmZyb20oKSBtYXkgaGF2ZSBhIF9zdGFydEF0IGJ1dCBub3QgX2luaXR0ZWQgeWV0KS4gSWYsIGZvciBleGFtcGxlLCBhIC5mcm9tVG8oKSB0d2VlbiB3aXRoIGEgc3RhZ2dlciAod2hpY2ggY3JlYXRlcyBhbiBpbnRlcm5hbCB0aW1lbGluZSkgZ2V0cyByZXZlcnRlZCBCRUZPUkUgc29tZSBvZiBpdHMgY2hpbGQgdHdlZW5zIHJlbmRlciBmb3IgdGhlIGZpcnN0IHRpbWUsIGl0IG1heSBub3QgcHJvcGVybHkgdHJpZ2dlciB0aGVtIHRvIHJldmVydC5cblxuICAgICAgICAgICAgaWYgKHRpbWUgIT09IHRoaXMuX3RpbWUgfHwgIXRoaXMuX3RzICYmICFwcmV2UGF1c2VkKSB7XG4gICAgICAgICAgICAgIC8vaW4gY2FzZSBhIHR3ZWVuIHBhdXNlcyBvciBzZWVrcyB0aGUgdGltZWxpbmUgd2hlbiByZW5kZXJpbmcsIGxpa2UgaW5zaWRlIG9mIGFuIG9uVXBkYXRlL29uQ29tcGxldGVcbiAgICAgICAgICAgICAgcGF1c2VUd2VlbiA9IDA7XG4gICAgICAgICAgICAgIG5leHQgJiYgKHRUaW1lICs9IHRoaXMuX3pUaW1lID0gYWRqdXN0ZWRUaW1lID8gLV90aW55TnVtIDogX3RpbnlOdW0pOyAvLyBpdCBkaWRuJ3QgZmluaXNoIHJlbmRlcmluZywgc28gYWRqdXN0IHpUaW1lIHNvIHRoYXQgc28gdGhhdCB0aGUgbmV4dCB0aW1lIHJlbmRlcigpIGlzIGNhbGxlZCBpdCdsbCBiZSBmb3JjZWQgKHRvIHJlbmRlciBhbnkgcmVtYWluaW5nIGNoaWxkcmVuKVxuXG4gICAgICAgICAgICAgIGJyZWFrO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cblxuICAgICAgICAgIGNoaWxkID0gbmV4dDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAocGF1c2VUd2VlbiAmJiAhc3VwcHJlc3NFdmVudHMpIHtcbiAgICAgICAgdGhpcy5wYXVzZSgpO1xuICAgICAgICBwYXVzZVR3ZWVuLnJlbmRlcih0aW1lID49IHByZXZUaW1lID8gMCA6IC1fdGlueU51bSkuX3pUaW1lID0gdGltZSA+PSBwcmV2VGltZSA/IDEgOiAtMTtcblxuICAgICAgICBpZiAodGhpcy5fdHMpIHtcbiAgICAgICAgICAvL3RoZSBjYWxsYmFjayByZXN1bWVkIHBsYXliYWNrISBTbyBzaW5jZSB3ZSBtYXkgaGF2ZSBoZWxkIGJhY2sgdGhlIHBsYXloZWFkIGR1ZSB0byB3aGVyZSB0aGUgcGF1c2UgaXMgcG9zaXRpb25lZCwgZ28gYWhlYWQgYW5kIGp1bXAgdG8gd2hlcmUgaXQncyBTVVBQT1NFRCB0byBiZSAoaWYgbm8gcGF1c2UgaGFwcGVuZWQpLlxuICAgICAgICAgIHRoaXMuX3N0YXJ0ID0gcHJldlN0YXJ0OyAvL2lmIHRoZSBwYXVzZSB3YXMgYXQgYW4gZWFybGllciB0aW1lIGFuZCB0aGUgdXNlciByZXN1bWVkIGluIHRoZSBjYWxsYmFjaywgaXQgY291bGQgcmVwb3NpdGlvbiB0aGUgdGltZWxpbmUgKGNoYW5naW5nIGl0cyBzdGFydFRpbWUpLCB0aHJvd2luZyB0aGluZ3Mgb2ZmIHNsaWdodGx5LCBzbyB3ZSBtYWtlIHN1cmUgdGhlIF9zdGFydCBkb2Vzbid0IHNoaWZ0LlxuXG4gICAgICAgICAgX3NldEVuZCh0aGlzKTtcblxuICAgICAgICAgIHJldHVybiB0aGlzLnJlbmRlcih0b3RhbFRpbWUsIHN1cHByZXNzRXZlbnRzLCBmb3JjZSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdGhpcy5fb25VcGRhdGUgJiYgIXN1cHByZXNzRXZlbnRzICYmIF9jYWxsYmFjayh0aGlzLCBcIm9uVXBkYXRlXCIsIHRydWUpO1xuICAgICAgaWYgKHRUaW1lID09PSB0RHVyICYmIHRoaXMuX3RUaW1lID49IHRoaXMudG90YWxEdXJhdGlvbigpIHx8ICF0VGltZSAmJiBwcmV2VGltZSkgaWYgKHByZXZTdGFydCA9PT0gdGhpcy5fc3RhcnQgfHwgTWF0aC5hYnModGltZVNjYWxlKSAhPT0gTWF0aC5hYnModGhpcy5fdHMpKSBpZiAoIXRoaXMuX2xvY2spIHtcbiAgICAgICAgLy8gcmVtZW1iZXIsIGEgY2hpbGQncyBjYWxsYmFjayBtYXkgYWx0ZXIgdGhpcyB0aW1lbGluZSdzIHBsYXloZWFkIG9yIHRpbWVTY2FsZSB3aGljaCBpcyB3aHkgd2UgbmVlZCB0byBhZGQgc29tZSBvZiB0aGVzZSBjaGVja3MuXG4gICAgICAgICh0b3RhbFRpbWUgfHwgIWR1cikgJiYgKHRUaW1lID09PSB0RHVyICYmIHRoaXMuX3RzID4gMCB8fCAhdFRpbWUgJiYgdGhpcy5fdHMgPCAwKSAmJiBfcmVtb3ZlRnJvbVBhcmVudCh0aGlzLCAxKTsgLy8gZG9uJ3QgcmVtb3ZlIGlmIHRoZSB0aW1lbGluZSBpcyByZXZlcnNlZCBhbmQgdGhlIHBsYXloZWFkIGlzbid0IGF0IDAsIG90aGVyd2lzZSB0bC5wcm9ncmVzcygxKS5yZXZlcnNlKCkgd29uJ3Qgd29yay4gT25seSByZW1vdmUgaWYgdGhlIHBsYXloZWFkIGlzIGF0IHRoZSBlbmQgYW5kIHRpbWVTY2FsZSBpcyBwb3NpdGl2ZSwgb3IgaWYgdGhlIHBsYXloZWFkIGlzIGF0IDAgYW5kIHRoZSB0aW1lU2NhbGUgaXMgbmVnYXRpdmUuXG5cbiAgICAgICAgaWYgKCFzdXBwcmVzc0V2ZW50cyAmJiAhKHRvdGFsVGltZSA8IDAgJiYgIXByZXZUaW1lKSAmJiAodFRpbWUgfHwgcHJldlRpbWUgfHwgIXREdXIpKSB7XG4gICAgICAgICAgX2NhbGxiYWNrKHRoaXMsIHRUaW1lID09PSB0RHVyICYmIHRvdGFsVGltZSA+PSAwID8gXCJvbkNvbXBsZXRlXCIgOiBcIm9uUmV2ZXJzZUNvbXBsZXRlXCIsIHRydWUpO1xuXG4gICAgICAgICAgdGhpcy5fcHJvbSAmJiAhKHRUaW1lIDwgdER1ciAmJiB0aGlzLnRpbWVTY2FsZSgpID4gMCkgJiYgdGhpcy5fcHJvbSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvMi5hZGQgPSBmdW5jdGlvbiBhZGQoY2hpbGQsIHBvc2l0aW9uKSB7XG4gICAgdmFyIF90aGlzMiA9IHRoaXM7XG5cbiAgICBfaXNOdW1iZXIocG9zaXRpb24pIHx8IChwb3NpdGlvbiA9IF9wYXJzZVBvc2l0aW9uKHRoaXMsIHBvc2l0aW9uLCBjaGlsZCkpO1xuXG4gICAgaWYgKCEoY2hpbGQgaW5zdGFuY2VvZiBBbmltYXRpb24pKSB7XG4gICAgICBpZiAoX2lzQXJyYXkoY2hpbGQpKSB7XG4gICAgICAgIGNoaWxkLmZvckVhY2goZnVuY3Rpb24gKG9iaikge1xuICAgICAgICAgIHJldHVybiBfdGhpczIuYWRkKG9iaiwgcG9zaXRpb24pO1xuICAgICAgICB9KTtcbiAgICAgICAgcmV0dXJuIHRoaXM7XG4gICAgICB9XG5cbiAgICAgIGlmIChfaXNTdHJpbmcoY2hpbGQpKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmFkZExhYmVsKGNoaWxkLCBwb3NpdGlvbik7XG4gICAgICB9XG5cbiAgICAgIGlmIChfaXNGdW5jdGlvbihjaGlsZCkpIHtcbiAgICAgICAgY2hpbGQgPSBUd2Vlbi5kZWxheWVkQ2FsbCgwLCBjaGlsZCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICByZXR1cm4gdGhpcztcbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcyAhPT0gY2hpbGQgPyBfYWRkVG9UaW1lbGluZSh0aGlzLCBjaGlsZCwgcG9zaXRpb24pIDogdGhpczsgLy9kb24ndCBhbGxvdyBhIHRpbWVsaW5lIHRvIGJlIGFkZGVkIHRvIGl0c2VsZiBhcyBhIGNoaWxkIVxuICB9O1xuXG4gIF9wcm90bzIuZ2V0Q2hpbGRyZW4gPSBmdW5jdGlvbiBnZXRDaGlsZHJlbihuZXN0ZWQsIHR3ZWVucywgdGltZWxpbmVzLCBpZ25vcmVCZWZvcmVUaW1lKSB7XG4gICAgaWYgKG5lc3RlZCA9PT0gdm9pZCAwKSB7XG4gICAgICBuZXN0ZWQgPSB0cnVlO1xuICAgIH1cblxuICAgIGlmICh0d2VlbnMgPT09IHZvaWQgMCkge1xuICAgICAgdHdlZW5zID0gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAodGltZWxpbmVzID09PSB2b2lkIDApIHtcbiAgICAgIHRpbWVsaW5lcyA9IHRydWU7XG4gICAgfVxuXG4gICAgaWYgKGlnbm9yZUJlZm9yZVRpbWUgPT09IHZvaWQgMCkge1xuICAgICAgaWdub3JlQmVmb3JlVGltZSA9IC1fYmlnTnVtO1xuICAgIH1cblxuICAgIHZhciBhID0gW10sXG4gICAgICAgIGNoaWxkID0gdGhpcy5fZmlyc3Q7XG5cbiAgICB3aGlsZSAoY2hpbGQpIHtcbiAgICAgIGlmIChjaGlsZC5fc3RhcnQgPj0gaWdub3JlQmVmb3JlVGltZSkge1xuICAgICAgICBpZiAoY2hpbGQgaW5zdGFuY2VvZiBUd2Vlbikge1xuICAgICAgICAgIHR3ZWVucyAmJiBhLnB1c2goY2hpbGQpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRpbWVsaW5lcyAmJiBhLnB1c2goY2hpbGQpO1xuICAgICAgICAgIG5lc3RlZCAmJiBhLnB1c2guYXBwbHkoYSwgY2hpbGQuZ2V0Q2hpbGRyZW4odHJ1ZSwgdHdlZW5zLCB0aW1lbGluZXMpKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBjaGlsZCA9IGNoaWxkLl9uZXh0O1xuICAgIH1cblxuICAgIHJldHVybiBhO1xuICB9O1xuXG4gIF9wcm90bzIuZ2V0QnlJZCA9IGZ1bmN0aW9uIGdldEJ5SWQoaWQpIHtcbiAgICB2YXIgYW5pbWF0aW9ucyA9IHRoaXMuZ2V0Q2hpbGRyZW4oMSwgMSwgMSksXG4gICAgICAgIGkgPSBhbmltYXRpb25zLmxlbmd0aDtcblxuICAgIHdoaWxlIChpLS0pIHtcbiAgICAgIGlmIChhbmltYXRpb25zW2ldLnZhcnMuaWQgPT09IGlkKSB7XG4gICAgICAgIHJldHVybiBhbmltYXRpb25zW2ldO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICBfcHJvdG8yLnJlbW92ZSA9IGZ1bmN0aW9uIHJlbW92ZShjaGlsZCkge1xuICAgIGlmIChfaXNTdHJpbmcoY2hpbGQpKSB7XG4gICAgICByZXR1cm4gdGhpcy5yZW1vdmVMYWJlbChjaGlsZCk7XG4gICAgfVxuXG4gICAgaWYgKF9pc0Z1bmN0aW9uKGNoaWxkKSkge1xuICAgICAgcmV0dXJuIHRoaXMua2lsbFR3ZWVuc09mKGNoaWxkKTtcbiAgICB9XG5cbiAgICBjaGlsZC5wYXJlbnQgPT09IHRoaXMgJiYgX3JlbW92ZUxpbmtlZExpc3RJdGVtKHRoaXMsIGNoaWxkKTtcblxuICAgIGlmIChjaGlsZCA9PT0gdGhpcy5fcmVjZW50KSB7XG4gICAgICB0aGlzLl9yZWNlbnQgPSB0aGlzLl9sYXN0O1xuICAgIH1cblxuICAgIHJldHVybiBfdW5jYWNoZSh0aGlzKTtcbiAgfTtcblxuICBfcHJvdG8yLnRvdGFsVGltZSA9IGZ1bmN0aW9uIHRvdGFsVGltZShfdG90YWxUaW1lMiwgc3VwcHJlc3NFdmVudHMpIHtcbiAgICBpZiAoIWFyZ3VtZW50cy5sZW5ndGgpIHtcbiAgICAgIHJldHVybiB0aGlzLl90VGltZTtcbiAgICB9XG5cbiAgICB0aGlzLl9mb3JjaW5nID0gMTtcblxuICAgIGlmICghdGhpcy5fZHAgJiYgdGhpcy5fdHMpIHtcbiAgICAgIC8vc3BlY2lhbCBjYXNlIGZvciB0aGUgZ2xvYmFsIHRpbWVsaW5lIChvciBhbnkgb3RoZXIgdGhhdCBoYXMgbm8gcGFyZW50IG9yIGRldGFjaGVkIHBhcmVudCkuXG4gICAgICB0aGlzLl9zdGFydCA9IF9yb3VuZFByZWNpc2UoX3RpY2tlci50aW1lIC0gKHRoaXMuX3RzID4gMCA/IF90b3RhbFRpbWUyIC8gdGhpcy5fdHMgOiAodGhpcy50b3RhbER1cmF0aW9uKCkgLSBfdG90YWxUaW1lMikgLyAtdGhpcy5fdHMpKTtcbiAgICB9XG5cbiAgICBfQW5pbWF0aW9uLnByb3RvdHlwZS50b3RhbFRpbWUuY2FsbCh0aGlzLCBfdG90YWxUaW1lMiwgc3VwcHJlc3NFdmVudHMpO1xuXG4gICAgdGhpcy5fZm9yY2luZyA9IDA7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH07XG5cbiAgX3Byb3RvMi5hZGRMYWJlbCA9IGZ1bmN0aW9uIGFkZExhYmVsKGxhYmVsLCBwb3NpdGlvbikge1xuICAgIHRoaXMubGFiZWxzW2xhYmVsXSA9IF9wYXJzZVBvc2l0aW9uKHRoaXMsIHBvc2l0aW9uKTtcbiAgICByZXR1cm4gdGhpcztcbiAgfTtcblxuICBfcHJvdG8yLnJlbW92ZUxhYmVsID0gZnVuY3Rpb24gcmVtb3ZlTGFiZWwobGFiZWwpIHtcbiAgICBkZWxldGUgdGhpcy5sYWJlbHNbbGFiZWxdO1xuICAgIHJldHVybiB0aGlzO1xuICB9O1xuXG4gIF9wcm90bzIuYWRkUGF1c2UgPSBmdW5jdGlvbiBhZGRQYXVzZShwb3NpdGlvbiwgY2FsbGJhY2ssIHBhcmFtcykge1xuICAgIHZhciB0ID0gVHdlZW4uZGVsYXllZENhbGwoMCwgY2FsbGJhY2sgfHwgX2VtcHR5RnVuYywgcGFyYW1zKTtcbiAgICB0LmRhdGEgPSBcImlzUGF1c2VcIjtcbiAgICB0aGlzLl9oYXNQYXVzZSA9IDE7XG4gICAgcmV0dXJuIF9hZGRUb1RpbWVsaW5lKHRoaXMsIHQsIF9wYXJzZVBvc2l0aW9uKHRoaXMsIHBvc2l0aW9uKSk7XG4gIH07XG5cbiAgX3Byb3RvMi5yZW1vdmVQYXVzZSA9IGZ1bmN0aW9uIHJlbW92ZVBhdXNlKHBvc2l0aW9uKSB7XG4gICAgdmFyIGNoaWxkID0gdGhpcy5fZmlyc3Q7XG4gICAgcG9zaXRpb24gPSBfcGFyc2VQb3NpdGlvbih0aGlzLCBwb3NpdGlvbik7XG5cbiAgICB3aGlsZSAoY2hpbGQpIHtcbiAgICAgIGlmIChjaGlsZC5fc3RhcnQgPT09IHBvc2l0aW9uICYmIGNoaWxkLmRhdGEgPT09IFwiaXNQYXVzZVwiKSB7XG4gICAgICAgIF9yZW1vdmVGcm9tUGFyZW50KGNoaWxkKTtcbiAgICAgIH1cblxuICAgICAgY2hpbGQgPSBjaGlsZC5fbmV4dDtcbiAgICB9XG4gIH07XG5cbiAgX3Byb3RvMi5raWxsVHdlZW5zT2YgPSBmdW5jdGlvbiBraWxsVHdlZW5zT2YodGFyZ2V0cywgcHJvcHMsIG9ubHlBY3RpdmUpIHtcbiAgICB2YXIgdHdlZW5zID0gdGhpcy5nZXRUd2VlbnNPZih0YXJnZXRzLCBvbmx5QWN0aXZlKSxcbiAgICAgICAgaSA9IHR3ZWVucy5sZW5ndGg7XG5cbiAgICB3aGlsZSAoaS0tKSB7XG4gICAgICBfb3ZlcndyaXRpbmdUd2VlbiAhPT0gdHdlZW5zW2ldICYmIHR3ZWVuc1tpXS5raWxsKHRhcmdldHMsIHByb3BzKTtcbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcztcbiAgfTtcblxuICBfcHJvdG8yLmdldFR3ZWVuc09mID0gZnVuY3Rpb24gZ2V0VHdlZW5zT2YodGFyZ2V0cywgb25seUFjdGl2ZSkge1xuICAgIHZhciBhID0gW10sXG4gICAgICAgIHBhcnNlZFRhcmdldHMgPSB0b0FycmF5KHRhcmdldHMpLFxuICAgICAgICBjaGlsZCA9IHRoaXMuX2ZpcnN0LFxuICAgICAgICBpc0dsb2JhbFRpbWUgPSBfaXNOdW1iZXIob25seUFjdGl2ZSksXG4gICAgICAgIC8vIGEgbnVtYmVyIGlzIGludGVycHJldGVkIGFzIGEgZ2xvYmFsIHRpbWUuIElmIHRoZSBhbmltYXRpb24gc3BhbnNcbiAgICBjaGlsZHJlbjtcblxuICAgIHdoaWxlIChjaGlsZCkge1xuICAgICAgaWYgKGNoaWxkIGluc3RhbmNlb2YgVHdlZW4pIHtcbiAgICAgICAgaWYgKF9hcnJheUNvbnRhaW5zQW55KGNoaWxkLl90YXJnZXRzLCBwYXJzZWRUYXJnZXRzKSAmJiAoaXNHbG9iYWxUaW1lID8gKCFfb3ZlcndyaXRpbmdUd2VlbiB8fCBjaGlsZC5faW5pdHRlZCAmJiBjaGlsZC5fdHMpICYmIGNoaWxkLmdsb2JhbFRpbWUoMCkgPD0gb25seUFjdGl2ZSAmJiBjaGlsZC5nbG9iYWxUaW1lKGNoaWxkLnRvdGFsRHVyYXRpb24oKSkgPiBvbmx5QWN0aXZlIDogIW9ubHlBY3RpdmUgfHwgY2hpbGQuaXNBY3RpdmUoKSkpIHtcbiAgICAgICAgICAvLyBub3RlOiBpZiB0aGlzIGlzIGZvciBvdmVyd3JpdGluZywgaXQgc2hvdWxkIG9ubHkgYmUgZm9yIHR3ZWVucyB0aGF0IGFyZW4ndCBwYXVzZWQgYW5kIGFyZSBpbml0dGVkLlxuICAgICAgICAgIGEucHVzaChjaGlsZCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoKGNoaWxkcmVuID0gY2hpbGQuZ2V0VHdlZW5zT2YocGFyc2VkVGFyZ2V0cywgb25seUFjdGl2ZSkpLmxlbmd0aCkge1xuICAgICAgICBhLnB1c2guYXBwbHkoYSwgY2hpbGRyZW4pO1xuICAgICAgfVxuXG4gICAgICBjaGlsZCA9IGNoaWxkLl9uZXh0O1xuICAgIH1cblxuICAgIHJldHVybiBhO1xuICB9IC8vIHBvdGVudGlhbCBmdXR1cmUgZmVhdHVyZSAtIHRhcmdldHMoKSBvbiB0aW1lbGluZXNcbiAgLy8gdGFyZ2V0cygpIHtcbiAgLy8gXHRsZXQgcmVzdWx0ID0gW107XG4gIC8vIFx0dGhpcy5nZXRDaGlsZHJlbih0cnVlLCB0cnVlLCBmYWxzZSkuZm9yRWFjaCh0ID0+IHJlc3VsdC5wdXNoKC4uLnQudGFyZ2V0cygpKSk7XG4gIC8vIFx0cmV0dXJuIHJlc3VsdC5maWx0ZXIoKHYsIGkpID0+IHJlc3VsdC5pbmRleE9mKHYpID09PSBpKTtcbiAgLy8gfVxuICA7XG5cbiAgX3Byb3RvMi50d2VlblRvID0gZnVuY3Rpb24gdHdlZW5Ubyhwb3NpdGlvbiwgdmFycykge1xuICAgIHZhcnMgPSB2YXJzIHx8IHt9O1xuXG4gICAgdmFyIHRsID0gdGhpcyxcbiAgICAgICAgZW5kVGltZSA9IF9wYXJzZVBvc2l0aW9uKHRsLCBwb3NpdGlvbiksXG4gICAgICAgIF92YXJzID0gdmFycyxcbiAgICAgICAgc3RhcnRBdCA9IF92YXJzLnN0YXJ0QXQsXG4gICAgICAgIF9vblN0YXJ0ID0gX3ZhcnMub25TdGFydCxcbiAgICAgICAgb25TdGFydFBhcmFtcyA9IF92YXJzLm9uU3RhcnRQYXJhbXMsXG4gICAgICAgIGltbWVkaWF0ZVJlbmRlciA9IF92YXJzLmltbWVkaWF0ZVJlbmRlcixcbiAgICAgICAgaW5pdHRlZCxcbiAgICAgICAgdHdlZW4gPSBUd2Vlbi50byh0bCwgX3NldERlZmF1bHRzKHtcbiAgICAgIGVhc2U6IHZhcnMuZWFzZSB8fCBcIm5vbmVcIixcbiAgICAgIGxhenk6IGZhbHNlLFxuICAgICAgaW1tZWRpYXRlUmVuZGVyOiBmYWxzZSxcbiAgICAgIHRpbWU6IGVuZFRpbWUsXG4gICAgICBvdmVyd3JpdGU6IFwiYXV0b1wiLFxuICAgICAgZHVyYXRpb246IHZhcnMuZHVyYXRpb24gfHwgTWF0aC5hYnMoKGVuZFRpbWUgLSAoc3RhcnRBdCAmJiBcInRpbWVcIiBpbiBzdGFydEF0ID8gc3RhcnRBdC50aW1lIDogdGwuX3RpbWUpKSAvIHRsLnRpbWVTY2FsZSgpKSB8fCBfdGlueU51bSxcbiAgICAgIG9uU3RhcnQ6IGZ1bmN0aW9uIG9uU3RhcnQoKSB7XG4gICAgICAgIHRsLnBhdXNlKCk7XG5cbiAgICAgICAgaWYgKCFpbml0dGVkKSB7XG4gICAgICAgICAgdmFyIGR1cmF0aW9uID0gdmFycy5kdXJhdGlvbiB8fCBNYXRoLmFicygoZW5kVGltZSAtIChzdGFydEF0ICYmIFwidGltZVwiIGluIHN0YXJ0QXQgPyBzdGFydEF0LnRpbWUgOiB0bC5fdGltZSkpIC8gdGwudGltZVNjYWxlKCkpO1xuICAgICAgICAgIHR3ZWVuLl9kdXIgIT09IGR1cmF0aW9uICYmIF9zZXREdXJhdGlvbih0d2VlbiwgZHVyYXRpb24sIDAsIDEpLnJlbmRlcih0d2Vlbi5fdGltZSwgdHJ1ZSwgdHJ1ZSk7XG4gICAgICAgICAgaW5pdHRlZCA9IDE7XG4gICAgICAgIH1cblxuICAgICAgICBfb25TdGFydCAmJiBfb25TdGFydC5hcHBseSh0d2Vlbiwgb25TdGFydFBhcmFtcyB8fCBbXSk7IC8vaW4gY2FzZSB0aGUgdXNlciBoYWQgYW4gb25TdGFydCBpbiB0aGUgdmFycyAtIHdlIGRvbid0IHdhbnQgdG8gb3ZlcndyaXRlIGl0LlxuICAgICAgfVxuICAgIH0sIHZhcnMpKTtcblxuICAgIHJldHVybiBpbW1lZGlhdGVSZW5kZXIgPyB0d2Vlbi5yZW5kZXIoMCkgOiB0d2VlbjtcbiAgfTtcblxuICBfcHJvdG8yLnR3ZWVuRnJvbVRvID0gZnVuY3Rpb24gdHdlZW5Gcm9tVG8oZnJvbVBvc2l0aW9uLCB0b1Bvc2l0aW9uLCB2YXJzKSB7XG4gICAgcmV0dXJuIHRoaXMudHdlZW5Ubyh0b1Bvc2l0aW9uLCBfc2V0RGVmYXVsdHMoe1xuICAgICAgc3RhcnRBdDoge1xuICAgICAgICB0aW1lOiBfcGFyc2VQb3NpdGlvbih0aGlzLCBmcm9tUG9zaXRpb24pXG4gICAgICB9XG4gICAgfSwgdmFycykpO1xuICB9O1xuXG4gIF9wcm90bzIucmVjZW50ID0gZnVuY3Rpb24gcmVjZW50KCkge1xuICAgIHJldHVybiB0aGlzLl9yZWNlbnQ7XG4gIH07XG5cbiAgX3Byb3RvMi5uZXh0TGFiZWwgPSBmdW5jdGlvbiBuZXh0TGFiZWwoYWZ0ZXJUaW1lKSB7XG4gICAgaWYgKGFmdGVyVGltZSA9PT0gdm9pZCAwKSB7XG4gICAgICBhZnRlclRpbWUgPSB0aGlzLl90aW1lO1xuICAgIH1cblxuICAgIHJldHVybiBfZ2V0TGFiZWxJbkRpcmVjdGlvbih0aGlzLCBfcGFyc2VQb3NpdGlvbih0aGlzLCBhZnRlclRpbWUpKTtcbiAgfTtcblxuICBfcHJvdG8yLnByZXZpb3VzTGFiZWwgPSBmdW5jdGlvbiBwcmV2aW91c0xhYmVsKGJlZm9yZVRpbWUpIHtcbiAgICBpZiAoYmVmb3JlVGltZSA9PT0gdm9pZCAwKSB7XG4gICAgICBiZWZvcmVUaW1lID0gdGhpcy5fdGltZTtcbiAgICB9XG5cbiAgICByZXR1cm4gX2dldExhYmVsSW5EaXJlY3Rpb24odGhpcywgX3BhcnNlUG9zaXRpb24odGhpcywgYmVmb3JlVGltZSksIDEpO1xuICB9O1xuXG4gIF9wcm90bzIuY3VycmVudExhYmVsID0gZnVuY3Rpb24gY3VycmVudExhYmVsKHZhbHVlKSB7XG4gICAgcmV0dXJuIGFyZ3VtZW50cy5sZW5ndGggPyB0aGlzLnNlZWsodmFsdWUsIHRydWUpIDogdGhpcy5wcmV2aW91c0xhYmVsKHRoaXMuX3RpbWUgKyBfdGlueU51bSk7XG4gIH07XG5cbiAgX3Byb3RvMi5zaGlmdENoaWxkcmVuID0gZnVuY3Rpb24gc2hpZnRDaGlsZHJlbihhbW91bnQsIGFkanVzdExhYmVscywgaWdub3JlQmVmb3JlVGltZSkge1xuICAgIGlmIChpZ25vcmVCZWZvcmVUaW1lID09PSB2b2lkIDApIHtcbiAgICAgIGlnbm9yZUJlZm9yZVRpbWUgPSAwO1xuICAgIH1cblxuICAgIHZhciBjaGlsZCA9IHRoaXMuX2ZpcnN0LFxuICAgICAgICBsYWJlbHMgPSB0aGlzLmxhYmVscyxcbiAgICAgICAgcDtcbiAgICBhbW91bnQgPSBfcm91bmRQcmVjaXNlKGFtb3VudCk7XG5cbiAgICB3aGlsZSAoY2hpbGQpIHtcbiAgICAgIGlmIChjaGlsZC5fc3RhcnQgPj0gaWdub3JlQmVmb3JlVGltZSkge1xuICAgICAgICBjaGlsZC5fc3RhcnQgKz0gYW1vdW50O1xuICAgICAgICBjaGlsZC5fZW5kICs9IGFtb3VudDtcbiAgICAgIH1cblxuICAgICAgY2hpbGQgPSBjaGlsZC5fbmV4dDtcbiAgICB9XG5cbiAgICBpZiAoYWRqdXN0TGFiZWxzKSB7XG4gICAgICBmb3IgKHAgaW4gbGFiZWxzKSB7XG4gICAgICAgIGlmIChsYWJlbHNbcF0gPj0gaWdub3JlQmVmb3JlVGltZSkge1xuICAgICAgICAgIGxhYmVsc1twXSArPSBhbW91bnQ7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gX3VuY2FjaGUodGhpcyk7XG4gIH07XG5cbiAgX3Byb3RvMi5pbnZhbGlkYXRlID0gZnVuY3Rpb24gaW52YWxpZGF0ZShzb2Z0KSB7XG4gICAgdmFyIGNoaWxkID0gdGhpcy5fZmlyc3Q7XG4gICAgdGhpcy5fbG9jayA9IDA7XG5cbiAgICB3aGlsZSAoY2hpbGQpIHtcbiAgICAgIGNoaWxkLmludmFsaWRhdGUoc29mdCk7XG4gICAgICBjaGlsZCA9IGNoaWxkLl9uZXh0O1xuICAgIH1cblxuICAgIHJldHVybiBfQW5pbWF0aW9uLnByb3RvdHlwZS5pbnZhbGlkYXRlLmNhbGwodGhpcywgc29mdCk7XG4gIH07XG5cbiAgX3Byb3RvMi5jbGVhciA9IGZ1bmN0aW9uIGNsZWFyKGluY2x1ZGVMYWJlbHMpIHtcbiAgICBpZiAoaW5jbHVkZUxhYmVscyA9PT0gdm9pZCAwKSB7XG4gICAgICBpbmNsdWRlTGFiZWxzID0gdHJ1ZTtcbiAgICB9XG5cbiAgICB2YXIgY2hpbGQgPSB0aGlzLl9maXJzdCxcbiAgICAgICAgbmV4dDtcblxuICAgIHdoaWxlIChjaGlsZCkge1xuICAgICAgbmV4dCA9IGNoaWxkLl9uZXh0O1xuICAgICAgdGhpcy5yZW1vdmUoY2hpbGQpO1xuICAgICAgY2hpbGQgPSBuZXh0O1xuICAgIH1cblxuICAgIHRoaXMuX2RwICYmICh0aGlzLl90aW1lID0gdGhpcy5fdFRpbWUgPSB0aGlzLl9wVGltZSA9IDApO1xuICAgIGluY2x1ZGVMYWJlbHMgJiYgKHRoaXMubGFiZWxzID0ge30pO1xuICAgIHJldHVybiBfdW5jYWNoZSh0aGlzKTtcbiAgfTtcblxuICBfcHJvdG8yLnRvdGFsRHVyYXRpb24gPSBmdW5jdGlvbiB0b3RhbER1cmF0aW9uKHZhbHVlKSB7XG4gICAgdmFyIG1heCA9IDAsXG4gICAgICAgIHNlbGYgPSB0aGlzLFxuICAgICAgICBjaGlsZCA9IHNlbGYuX2xhc3QsXG4gICAgICAgIHByZXZTdGFydCA9IF9iaWdOdW0sXG4gICAgICAgIHByZXYsXG4gICAgICAgIHN0YXJ0LFxuICAgICAgICBwYXJlbnQ7XG5cbiAgICBpZiAoYXJndW1lbnRzLmxlbmd0aCkge1xuICAgICAgcmV0dXJuIHNlbGYudGltZVNjYWxlKChzZWxmLl9yZXBlYXQgPCAwID8gc2VsZi5kdXJhdGlvbigpIDogc2VsZi50b3RhbER1cmF0aW9uKCkpIC8gKHNlbGYucmV2ZXJzZWQoKSA/IC12YWx1ZSA6IHZhbHVlKSk7XG4gICAgfVxuXG4gICAgaWYgKHNlbGYuX2RpcnR5KSB7XG4gICAgICBwYXJlbnQgPSBzZWxmLnBhcmVudDtcblxuICAgICAgd2hpbGUgKGNoaWxkKSB7XG4gICAgICAgIHByZXYgPSBjaGlsZC5fcHJldjsgLy9yZWNvcmQgaXQgaGVyZSBpbiBjYXNlIHRoZSB0d2VlbiBjaGFuZ2VzIHBvc2l0aW9uIGluIHRoZSBzZXF1ZW5jZS4uLlxuXG4gICAgICAgIGNoaWxkLl9kaXJ0eSAmJiBjaGlsZC50b3RhbER1cmF0aW9uKCk7IC8vY291bGQgY2hhbmdlIHRoZSB0d2Vlbi5fc3RhcnRUaW1lLCBzbyBtYWtlIHN1cmUgdGhlIGFuaW1hdGlvbidzIGNhY2hlIGlzIGNsZWFuIGJlZm9yZSBhbmFseXppbmcgaXQuXG5cbiAgICAgICAgc3RhcnQgPSBjaGlsZC5fc3RhcnQ7XG5cbiAgICAgICAgaWYgKHN0YXJ0ID4gcHJldlN0YXJ0ICYmIHNlbGYuX3NvcnQgJiYgY2hpbGQuX3RzICYmICFzZWxmLl9sb2NrKSB7XG4gICAgICAgICAgLy9pbiBjYXNlIG9uZSBvZiB0aGUgdHdlZW5zIHNoaWZ0ZWQgb3V0IG9mIG9yZGVyLCBpdCBuZWVkcyB0byBiZSByZS1pbnNlcnRlZCBpbnRvIHRoZSBjb3JyZWN0IHBvc2l0aW9uIGluIHRoZSBzZXF1ZW5jZVxuICAgICAgICAgIHNlbGYuX2xvY2sgPSAxOyAvL3ByZXZlbnQgZW5kbGVzcyByZWN1cnNpdmUgY2FsbHMgLSB0aGVyZSBhcmUgbWV0aG9kcyB0aGF0IGdldCB0cmlnZ2VyZWQgdGhhdCBjaGVjayBkdXJhdGlvbi90b3RhbER1cmF0aW9uIHdoZW4gd2UgYWRkKCkuXG5cbiAgICAgICAgICBfYWRkVG9UaW1lbGluZShzZWxmLCBjaGlsZCwgc3RhcnQgLSBjaGlsZC5fZGVsYXksIDEpLl9sb2NrID0gMDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBwcmV2U3RhcnQgPSBzdGFydDtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChzdGFydCA8IDAgJiYgY2hpbGQuX3RzKSB7XG4gICAgICAgICAgLy9jaGlsZHJlbiBhcmVuJ3QgYWxsb3dlZCB0byBoYXZlIG5lZ2F0aXZlIHN0YXJ0VGltZXMgdW5sZXNzIHNtb290aENoaWxkVGltaW5nIGlzIHRydWUsIHNvIGFkanVzdCBoZXJlIGlmIG9uZSBpcyBmb3VuZC5cbiAgICAgICAgICBtYXggLT0gc3RhcnQ7XG5cbiAgICAgICAgICBpZiAoIXBhcmVudCAmJiAhc2VsZi5fZHAgfHwgcGFyZW50ICYmIHBhcmVudC5zbW9vdGhDaGlsZFRpbWluZykge1xuICAgICAgICAgICAgc2VsZi5fc3RhcnQgKz0gX3JvdW5kUHJlY2lzZShzdGFydCAvIHNlbGYuX3RzKTtcbiAgICAgICAgICAgIHNlbGYuX3RpbWUgLT0gc3RhcnQ7XG4gICAgICAgICAgICBzZWxmLl90VGltZSAtPSBzdGFydDtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBzZWxmLnNoaWZ0Q2hpbGRyZW4oLXN0YXJ0LCBmYWxzZSwgLTFlOTk5KTtcbiAgICAgICAgICBwcmV2U3RhcnQgPSAwO1xuICAgICAgICB9XG5cbiAgICAgICAgY2hpbGQuX2VuZCA+IG1heCAmJiBjaGlsZC5fdHMgJiYgKG1heCA9IGNoaWxkLl9lbmQpO1xuICAgICAgICBjaGlsZCA9IHByZXY7XG4gICAgICB9XG5cbiAgICAgIF9zZXREdXJhdGlvbihzZWxmLCBzZWxmID09PSBfZ2xvYmFsVGltZWxpbmUgJiYgc2VsZi5fdGltZSA+IG1heCA/IHNlbGYuX3RpbWUgOiBtYXgsIDEsIDEpO1xuXG4gICAgICBzZWxmLl9kaXJ0eSA9IDA7XG4gICAgfVxuXG4gICAgcmV0dXJuIHNlbGYuX3REdXI7XG4gIH07XG5cbiAgVGltZWxpbmUudXBkYXRlUm9vdCA9IGZ1bmN0aW9uIHVwZGF0ZVJvb3QodGltZSkge1xuICAgIGlmIChfZ2xvYmFsVGltZWxpbmUuX3RzKSB7XG4gICAgICBfbGF6eVNhZmVSZW5kZXIoX2dsb2JhbFRpbWVsaW5lLCBfcGFyZW50VG9DaGlsZFRvdGFsVGltZSh0aW1lLCBfZ2xvYmFsVGltZWxpbmUpKTtcblxuICAgICAgX2xhc3RSZW5kZXJlZEZyYW1lID0gX3RpY2tlci5mcmFtZTtcbiAgICB9XG5cbiAgICBpZiAoX3RpY2tlci5mcmFtZSA+PSBfbmV4dEdDRnJhbWUpIHtcbiAgICAgIF9uZXh0R0NGcmFtZSArPSBfY29uZmlnLmF1dG9TbGVlcCB8fCAxMjA7XG4gICAgICB2YXIgY2hpbGQgPSBfZ2xvYmFsVGltZWxpbmUuX2ZpcnN0O1xuICAgICAgaWYgKCFjaGlsZCB8fCAhY2hpbGQuX3RzKSBpZiAoX2NvbmZpZy5hdXRvU2xlZXAgJiYgX3RpY2tlci5fbGlzdGVuZXJzLmxlbmd0aCA8IDIpIHtcbiAgICAgICAgd2hpbGUgKGNoaWxkICYmICFjaGlsZC5fdHMpIHtcbiAgICAgICAgICBjaGlsZCA9IGNoaWxkLl9uZXh0O1xuICAgICAgICB9XG5cbiAgICAgICAgY2hpbGQgfHwgX3RpY2tlci5zbGVlcCgpO1xuICAgICAgfVxuICAgIH1cbiAgfTtcblxuICByZXR1cm4gVGltZWxpbmU7XG59KEFuaW1hdGlvbik7XG5cbl9zZXREZWZhdWx0cyhUaW1lbGluZS5wcm90b3R5cGUsIHtcbiAgX2xvY2s6IDAsXG4gIF9oYXNQYXVzZTogMCxcbiAgX2ZvcmNpbmc6IDBcbn0pO1xuXG52YXIgX2FkZENvbXBsZXhTdHJpbmdQcm9wVHdlZW4gPSBmdW5jdGlvbiBfYWRkQ29tcGxleFN0cmluZ1Byb3BUd2Vlbih0YXJnZXQsIHByb3AsIHN0YXJ0LCBlbmQsIHNldHRlciwgc3RyaW5nRmlsdGVyLCBmdW5jUGFyYW0pIHtcbiAgLy9ub3RlOiB3ZSBjYWxsIF9hZGRDb21wbGV4U3RyaW5nUHJvcFR3ZWVuLmNhbGwodHdlZW5JbnN0YW5jZS4uLikgdG8gZW5zdXJlIHRoYXQgaXQncyBzY29wZWQgcHJvcGVybHkuIFdlIG1heSBjYWxsIGl0IGZyb20gd2l0aGluIGEgcGx1Z2luIHRvbywgdGh1cyBcInRoaXNcIiB3b3VsZCByZWZlciB0byB0aGUgcGx1Z2luLlxuICB2YXIgcHQgPSBuZXcgUHJvcFR3ZWVuKHRoaXMuX3B0LCB0YXJnZXQsIHByb3AsIDAsIDEsIF9yZW5kZXJDb21wbGV4U3RyaW5nLCBudWxsLCBzZXR0ZXIpLFxuICAgICAgaW5kZXggPSAwLFxuICAgICAgbWF0Y2hJbmRleCA9IDAsXG4gICAgICByZXN1bHQsXG4gICAgICBzdGFydE51bXMsXG4gICAgICBjb2xvcixcbiAgICAgIGVuZE51bSxcbiAgICAgIGNodW5rLFxuICAgICAgc3RhcnROdW0sXG4gICAgICBoYXNSYW5kb20sXG4gICAgICBhO1xuICBwdC5iID0gc3RhcnQ7XG4gIHB0LmUgPSBlbmQ7XG4gIHN0YXJ0ICs9IFwiXCI7IC8vZW5zdXJlIHZhbHVlcyBhcmUgc3RyaW5nc1xuXG4gIGVuZCArPSBcIlwiO1xuXG4gIGlmIChoYXNSYW5kb20gPSB+ZW5kLmluZGV4T2YoXCJyYW5kb20oXCIpKSB7XG4gICAgZW5kID0gX3JlcGxhY2VSYW5kb20oZW5kKTtcbiAgfVxuXG4gIGlmIChzdHJpbmdGaWx0ZXIpIHtcbiAgICBhID0gW3N0YXJ0LCBlbmRdO1xuICAgIHN0cmluZ0ZpbHRlcihhLCB0YXJnZXQsIHByb3ApOyAvL3Bhc3MgYW4gYXJyYXkgd2l0aCB0aGUgc3RhcnRpbmcgYW5kIGVuZGluZyB2YWx1ZXMgYW5kIGxldCB0aGUgZmlsdGVyIGRvIHdoYXRldmVyIGl0IG5lZWRzIHRvIHRoZSB2YWx1ZXMuXG5cbiAgICBzdGFydCA9IGFbMF07XG4gICAgZW5kID0gYVsxXTtcbiAgfVxuXG4gIHN0YXJ0TnVtcyA9IHN0YXJ0Lm1hdGNoKF9jb21wbGV4U3RyaW5nTnVtRXhwKSB8fCBbXTtcblxuICB3aGlsZSAocmVzdWx0ID0gX2NvbXBsZXhTdHJpbmdOdW1FeHAuZXhlYyhlbmQpKSB7XG4gICAgZW5kTnVtID0gcmVzdWx0WzBdO1xuICAgIGNodW5rID0gZW5kLnN1YnN0cmluZyhpbmRleCwgcmVzdWx0LmluZGV4KTtcblxuICAgIGlmIChjb2xvcikge1xuICAgICAgY29sb3IgPSAoY29sb3IgKyAxKSAlIDU7XG4gICAgfSBlbHNlIGlmIChjaHVuay5zdWJzdHIoLTUpID09PSBcInJnYmEoXCIpIHtcbiAgICAgIGNvbG9yID0gMTtcbiAgICB9XG5cbiAgICBpZiAoZW5kTnVtICE9PSBzdGFydE51bXNbbWF0Y2hJbmRleCsrXSkge1xuICAgICAgc3RhcnROdW0gPSBwYXJzZUZsb2F0KHN0YXJ0TnVtc1ttYXRjaEluZGV4IC0gMV0pIHx8IDA7IC8vdGhlc2UgbmVzdGVkIFByb3BUd2VlbnMgYXJlIGhhbmRsZWQgaW4gYSBzcGVjaWFsIHdheSAtIHdlJ2xsIG5ldmVyIGFjdHVhbGx5IGNhbGwgYSByZW5kZXIgb3Igc2V0dGVyIG1ldGhvZCBvbiB0aGVtLiBXZSdsbCBqdXN0IGxvb3AgdGhyb3VnaCB0aGVtIGluIHRoZSBwYXJlbnQgY29tcGxleCBzdHJpbmcgUHJvcFR3ZWVuJ3MgcmVuZGVyIG1ldGhvZC5cblxuICAgICAgcHQuX3B0ID0ge1xuICAgICAgICBfbmV4dDogcHQuX3B0LFxuICAgICAgICBwOiBjaHVuayB8fCBtYXRjaEluZGV4ID09PSAxID8gY2h1bmsgOiBcIixcIixcbiAgICAgICAgLy9ub3RlOiBTVkcgc3BlYyBhbGxvd3Mgb21pc3Npb24gb2YgY29tbWEvc3BhY2Ugd2hlbiBhIG5lZ2F0aXZlIHNpZ24gaXMgd2VkZ2VkIGJldHdlZW4gdHdvIG51bWJlcnMsIGxpa2UgMi41LTUuMyBpbnN0ZWFkIG9mIDIuNSwtNS4zIGJ1dCB3aGVuIHR3ZWVuaW5nLCB0aGUgbmVnYXRpdmUgdmFsdWUgbWF5IHN3aXRjaCB0byBwb3NpdGl2ZSwgc28gd2UgaW5zZXJ0IHRoZSBjb21tYSBqdXN0IGluIGNhc2UuXG4gICAgICAgIHM6IHN0YXJ0TnVtLFxuICAgICAgICBjOiBlbmROdW0uY2hhckF0KDEpID09PSBcIj1cIiA/IF9wYXJzZVJlbGF0aXZlKHN0YXJ0TnVtLCBlbmROdW0pIC0gc3RhcnROdW0gOiBwYXJzZUZsb2F0KGVuZE51bSkgLSBzdGFydE51bSxcbiAgICAgICAgbTogY29sb3IgJiYgY29sb3IgPCA0ID8gTWF0aC5yb3VuZCA6IDBcbiAgICAgIH07XG4gICAgICBpbmRleCA9IF9jb21wbGV4U3RyaW5nTnVtRXhwLmxhc3RJbmRleDtcbiAgICB9XG4gIH1cblxuICBwdC5jID0gaW5kZXggPCBlbmQubGVuZ3RoID8gZW5kLnN1YnN0cmluZyhpbmRleCwgZW5kLmxlbmd0aCkgOiBcIlwiOyAvL3dlIHVzZSB0aGUgXCJjXCIgb2YgdGhlIFByb3BUd2VlbiB0byBzdG9yZSB0aGUgZmluYWwgcGFydCBvZiB0aGUgc3RyaW5nIChhZnRlciB0aGUgbGFzdCBudW1iZXIpXG5cbiAgcHQuZnAgPSBmdW5jUGFyYW07XG5cbiAgaWYgKF9yZWxFeHAudGVzdChlbmQpIHx8IGhhc1JhbmRvbSkge1xuICAgIHB0LmUgPSAwOyAvL2lmIHRoZSBlbmQgc3RyaW5nIGNvbnRhaW5zIHJlbGF0aXZlIHZhbHVlcyBvciBkeW5hbWljIHJhbmRvbSguLi4pIHZhbHVlcywgZGVsZXRlIHRoZSBlbmQgaXQgc28gdGhhdCBvbiB0aGUgZmluYWwgcmVuZGVyIHdlIGRvbid0IGFjdHVhbGx5IHNldCBpdCB0byB0aGUgc3RyaW5nIHdpdGggKz0gb3IgLT0gY2hhcmFjdGVycyAoZm9yY2VzIGl0IHRvIHVzZSB0aGUgY2FsY3VsYXRlZCB2YWx1ZSkuXG4gIH1cblxuICB0aGlzLl9wdCA9IHB0OyAvL3N0YXJ0IHRoZSBsaW5rZWQgbGlzdCB3aXRoIHRoaXMgbmV3IFByb3BUd2Vlbi4gUmVtZW1iZXIsIHdlIGNhbGwgX2FkZENvbXBsZXhTdHJpbmdQcm9wVHdlZW4uY2FsbCh0d2Vlbkluc3RhbmNlLi4uKSB0byBlbnN1cmUgdGhhdCBpdCdzIHNjb3BlZCBwcm9wZXJseS4gV2UgbWF5IGNhbGwgaXQgZnJvbSB3aXRoaW4gYSBwbHVnaW4gdG9vLCB0aHVzIFwidGhpc1wiIHdvdWxkIHJlZmVyIHRvIHRoZSBwbHVnaW4uXG5cbiAgcmV0dXJuIHB0O1xufSxcbiAgICBfYWRkUHJvcFR3ZWVuID0gZnVuY3Rpb24gX2FkZFByb3BUd2Vlbih0YXJnZXQsIHByb3AsIHN0YXJ0LCBlbmQsIGluZGV4LCB0YXJnZXRzLCBtb2RpZmllciwgc3RyaW5nRmlsdGVyLCBmdW5jUGFyYW0sIG9wdGlvbmFsKSB7XG4gIF9pc0Z1bmN0aW9uKGVuZCkgJiYgKGVuZCA9IGVuZChpbmRleCB8fCAwLCB0YXJnZXQsIHRhcmdldHMpKTtcbiAgdmFyIGN1cnJlbnRWYWx1ZSA9IHRhcmdldFtwcm9wXSxcbiAgICAgIHBhcnNlZFN0YXJ0ID0gc3RhcnQgIT09IFwiZ2V0XCIgPyBzdGFydCA6ICFfaXNGdW5jdGlvbihjdXJyZW50VmFsdWUpID8gY3VycmVudFZhbHVlIDogZnVuY1BhcmFtID8gdGFyZ2V0W3Byb3AuaW5kZXhPZihcInNldFwiKSB8fCAhX2lzRnVuY3Rpb24odGFyZ2V0W1wiZ2V0XCIgKyBwcm9wLnN1YnN0cigzKV0pID8gcHJvcCA6IFwiZ2V0XCIgKyBwcm9wLnN1YnN0cigzKV0oZnVuY1BhcmFtKSA6IHRhcmdldFtwcm9wXSgpLFxuICAgICAgc2V0dGVyID0gIV9pc0Z1bmN0aW9uKGN1cnJlbnRWYWx1ZSkgPyBfc2V0dGVyUGxhaW4gOiBmdW5jUGFyYW0gPyBfc2V0dGVyRnVuY1dpdGhQYXJhbSA6IF9zZXR0ZXJGdW5jLFxuICAgICAgcHQ7XG5cbiAgaWYgKF9pc1N0cmluZyhlbmQpKSB7XG4gICAgaWYgKH5lbmQuaW5kZXhPZihcInJhbmRvbShcIikpIHtcbiAgICAgIGVuZCA9IF9yZXBsYWNlUmFuZG9tKGVuZCk7XG4gICAgfVxuXG4gICAgaWYgKGVuZC5jaGFyQXQoMSkgPT09IFwiPVwiKSB7XG4gICAgICBwdCA9IF9wYXJzZVJlbGF0aXZlKHBhcnNlZFN0YXJ0LCBlbmQpICsgKGdldFVuaXQocGFyc2VkU3RhcnQpIHx8IDApO1xuXG4gICAgICBpZiAocHQgfHwgcHQgPT09IDApIHtcbiAgICAgICAgLy8gdG8gYXZvaWQgaXNOYU4sIGxpa2UgaWYgc29tZW9uZSBwYXNzZXMgaW4gYSB2YWx1ZSBsaWtlIFwiIT0gd2hhdGV2ZXJcIlxuICAgICAgICBlbmQgPSBwdDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBpZiAoIW9wdGlvbmFsIHx8IHBhcnNlZFN0YXJ0ICE9PSBlbmQgfHwgX2ZvcmNlQWxsUHJvcFR3ZWVucykge1xuICAgIGlmICghaXNOYU4ocGFyc2VkU3RhcnQgKiBlbmQpICYmIGVuZCAhPT0gXCJcIikge1xuICAgICAgLy8gZnVuIGZhY3Q6IGFueSBudW1iZXIgbXVsdGlwbGllZCBieSBcIlwiIGlzIGV2YWx1YXRlZCBhcyB0aGUgbnVtYmVyIDAhXG4gICAgICBwdCA9IG5ldyBQcm9wVHdlZW4odGhpcy5fcHQsIHRhcmdldCwgcHJvcCwgK3BhcnNlZFN0YXJ0IHx8IDAsIGVuZCAtIChwYXJzZWRTdGFydCB8fCAwKSwgdHlwZW9mIGN1cnJlbnRWYWx1ZSA9PT0gXCJib29sZWFuXCIgPyBfcmVuZGVyQm9vbGVhbiA6IF9yZW5kZXJQbGFpbiwgMCwgc2V0dGVyKTtcbiAgICAgIGZ1bmNQYXJhbSAmJiAocHQuZnAgPSBmdW5jUGFyYW0pO1xuICAgICAgbW9kaWZpZXIgJiYgcHQubW9kaWZpZXIobW9kaWZpZXIsIHRoaXMsIHRhcmdldCk7XG4gICAgICByZXR1cm4gdGhpcy5fcHQgPSBwdDtcbiAgICB9XG5cbiAgICAhY3VycmVudFZhbHVlICYmICEocHJvcCBpbiB0YXJnZXQpICYmIF9taXNzaW5nUGx1Z2luKHByb3AsIGVuZCk7XG4gICAgcmV0dXJuIF9hZGRDb21wbGV4U3RyaW5nUHJvcFR3ZWVuLmNhbGwodGhpcywgdGFyZ2V0LCBwcm9wLCBwYXJzZWRTdGFydCwgZW5kLCBzZXR0ZXIsIHN0cmluZ0ZpbHRlciB8fCBfY29uZmlnLnN0cmluZ0ZpbHRlciwgZnVuY1BhcmFtKTtcbiAgfVxufSxcbiAgICAvL2NyZWF0ZXMgYSBjb3B5IG9mIHRoZSB2YXJzIG9iamVjdCBhbmQgcHJvY2Vzc2VzIGFueSBmdW5jdGlvbi1iYXNlZCB2YWx1ZXMgKHB1dHRpbmcgdGhlIHJlc3VsdGluZyB2YWx1ZXMgZGlyZWN0bHkgaW50byB0aGUgY29weSkgYXMgd2VsbCBhcyBzdHJpbmdzIHdpdGggXCJyYW5kb20oKVwiIGluIHRoZW0uIEl0IGRvZXMgTk9UIHByb2Nlc3MgcmVsYXRpdmUgdmFsdWVzLlxuX3Byb2Nlc3NWYXJzID0gZnVuY3Rpb24gX3Byb2Nlc3NWYXJzKHZhcnMsIGluZGV4LCB0YXJnZXQsIHRhcmdldHMsIHR3ZWVuKSB7XG4gIF9pc0Z1bmN0aW9uKHZhcnMpICYmICh2YXJzID0gX3BhcnNlRnVuY09yU3RyaW5nKHZhcnMsIHR3ZWVuLCBpbmRleCwgdGFyZ2V0LCB0YXJnZXRzKSk7XG5cbiAgaWYgKCFfaXNPYmplY3QodmFycykgfHwgdmFycy5zdHlsZSAmJiB2YXJzLm5vZGVUeXBlIHx8IF9pc0FycmF5KHZhcnMpIHx8IF9pc1R5cGVkQXJyYXkodmFycykpIHtcbiAgICByZXR1cm4gX2lzU3RyaW5nKHZhcnMpID8gX3BhcnNlRnVuY09yU3RyaW5nKHZhcnMsIHR3ZWVuLCBpbmRleCwgdGFyZ2V0LCB0YXJnZXRzKSA6IHZhcnM7XG4gIH1cblxuICB2YXIgY29weSA9IHt9LFxuICAgICAgcDtcblxuICBmb3IgKHAgaW4gdmFycykge1xuICAgIGNvcHlbcF0gPSBfcGFyc2VGdW5jT3JTdHJpbmcodmFyc1twXSwgdHdlZW4sIGluZGV4LCB0YXJnZXQsIHRhcmdldHMpO1xuICB9XG5cbiAgcmV0dXJuIGNvcHk7XG59LFxuICAgIF9jaGVja1BsdWdpbiA9IGZ1bmN0aW9uIF9jaGVja1BsdWdpbihwcm9wZXJ0eSwgdmFycywgdHdlZW4sIGluZGV4LCB0YXJnZXQsIHRhcmdldHMpIHtcbiAgdmFyIHBsdWdpbiwgcHQsIHB0TG9va3VwLCBpO1xuXG4gIGlmIChfcGx1Z2luc1twcm9wZXJ0eV0gJiYgKHBsdWdpbiA9IG5ldyBfcGx1Z2luc1twcm9wZXJ0eV0oKSkuaW5pdCh0YXJnZXQsIHBsdWdpbi5yYXdWYXJzID8gdmFyc1twcm9wZXJ0eV0gOiBfcHJvY2Vzc1ZhcnModmFyc1twcm9wZXJ0eV0sIGluZGV4LCB0YXJnZXQsIHRhcmdldHMsIHR3ZWVuKSwgdHdlZW4sIGluZGV4LCB0YXJnZXRzKSAhPT0gZmFsc2UpIHtcbiAgICB0d2Vlbi5fcHQgPSBwdCA9IG5ldyBQcm9wVHdlZW4odHdlZW4uX3B0LCB0YXJnZXQsIHByb3BlcnR5LCAwLCAxLCBwbHVnaW4ucmVuZGVyLCBwbHVnaW4sIDAsIHBsdWdpbi5wcmlvcml0eSk7XG5cbiAgICBpZiAodHdlZW4gIT09IF9xdWlja1R3ZWVuKSB7XG4gICAgICBwdExvb2t1cCA9IHR3ZWVuLl9wdExvb2t1cFt0d2Vlbi5fdGFyZ2V0cy5pbmRleE9mKHRhcmdldCldOyAvL25vdGU6IHdlIGNhbid0IHVzZSB0d2Vlbi5fcHRMb29rdXBbaW5kZXhdIGJlY2F1c2UgZm9yIHN0YWdnZXJlZCB0d2VlbnMsIHRoZSBpbmRleCBmcm9tIHRoZSBmdWxsVGFyZ2V0cyBhcnJheSB3b24ndCBtYXRjaCB3aGF0IGl0IGlzIGluIGVhY2ggaW5kaXZpZHVhbCB0d2VlbiB0aGF0IHNwYXducyBmcm9tIHRoZSBzdGFnZ2VyLlxuXG4gICAgICBpID0gcGx1Z2luLl9wcm9wcy5sZW5ndGg7XG5cbiAgICAgIHdoaWxlIChpLS0pIHtcbiAgICAgICAgcHRMb29rdXBbcGx1Z2luLl9wcm9wc1tpXV0gPSBwdDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gcGx1Z2luO1xufSxcbiAgICBfb3ZlcndyaXRpbmdUd2VlbixcbiAgICAvL3N0b3JlIGEgcmVmZXJlbmNlIHRlbXBvcmFyaWx5IHNvIHdlIGNhbiBhdm9pZCBvdmVyd3JpdGluZyBpdHNlbGYuXG5fZm9yY2VBbGxQcm9wVHdlZW5zLFxuICAgIF9pbml0VHdlZW4gPSBmdW5jdGlvbiBfaW5pdFR3ZWVuKHR3ZWVuLCB0aW1lLCB0VGltZSkge1xuICB2YXIgdmFycyA9IHR3ZWVuLnZhcnMsXG4gICAgICBlYXNlID0gdmFycy5lYXNlLFxuICAgICAgc3RhcnRBdCA9IHZhcnMuc3RhcnRBdCxcbiAgICAgIGltbWVkaWF0ZVJlbmRlciA9IHZhcnMuaW1tZWRpYXRlUmVuZGVyLFxuICAgICAgbGF6eSA9IHZhcnMubGF6eSxcbiAgICAgIG9uVXBkYXRlID0gdmFycy5vblVwZGF0ZSxcbiAgICAgIHJ1bkJhY2t3YXJkcyA9IHZhcnMucnVuQmFja3dhcmRzLFxuICAgICAgeW95b0Vhc2UgPSB2YXJzLnlveW9FYXNlLFxuICAgICAga2V5ZnJhbWVzID0gdmFycy5rZXlmcmFtZXMsXG4gICAgICBhdXRvUmV2ZXJ0ID0gdmFycy5hdXRvUmV2ZXJ0LFxuICAgICAgZHVyID0gdHdlZW4uX2R1cixcbiAgICAgIHByZXZTdGFydEF0ID0gdHdlZW4uX3N0YXJ0QXQsXG4gICAgICB0YXJnZXRzID0gdHdlZW4uX3RhcmdldHMsXG4gICAgICBwYXJlbnQgPSB0d2Vlbi5wYXJlbnQsXG4gICAgICBmdWxsVGFyZ2V0cyA9IHBhcmVudCAmJiBwYXJlbnQuZGF0YSA9PT0gXCJuZXN0ZWRcIiA/IHBhcmVudC52YXJzLnRhcmdldHMgOiB0YXJnZXRzLFxuICAgICAgYXV0b092ZXJ3cml0ZSA9IHR3ZWVuLl9vdmVyd3JpdGUgPT09IFwiYXV0b1wiICYmICFfc3VwcHJlc3NPdmVyd3JpdGVzLFxuICAgICAgdGwgPSB0d2Vlbi50aW1lbGluZSxcbiAgICAgIHJldmVyc2VFYXNlID0gdmFycy5lYXNlUmV2ZXJzZSB8fCB5b3lvRWFzZSxcbiAgICAgIGNsZWFuVmFycyxcbiAgICAgIGksXG4gICAgICBwLFxuICAgICAgcHQsXG4gICAgICB0YXJnZXQsXG4gICAgICBoYXNQcmlvcml0eSxcbiAgICAgIGdzRGF0YSxcbiAgICAgIGhhcm5lc3MsXG4gICAgICBwbHVnaW4sXG4gICAgICBwdExvb2t1cCxcbiAgICAgIGluZGV4LFxuICAgICAgaGFybmVzc1ZhcnMsXG4gICAgICBvdmVyd3JpdHRlbjtcbiAgdGwgJiYgKCFrZXlmcmFtZXMgfHwgIWVhc2UpICYmIChlYXNlID0gXCJub25lXCIpO1xuICB0d2Vlbi5fZWFzZSA9IF9wYXJzZUVhc2UoZWFzZSwgX2RlZmF1bHRzLmVhc2UpO1xuICB0d2Vlbi5fckVhc2UgPSByZXZlcnNlRWFzZSAmJiAoX3BhcnNlRWFzZShyZXZlcnNlRWFzZSkgfHwgdHdlZW4uX2Vhc2UpO1xuICB0d2Vlbi5fZnJvbSA9ICF0bCAmJiAhIXZhcnMucnVuQmFja3dhcmRzOyAvL25lc3RlZCB0aW1lbGluZXMgc2hvdWxkIG5ldmVyIHJ1biBiYWNrd2FyZHMgLSB0aGUgYmFja3dhcmRzLW5lc3MgaXMgaW4gdGhlIGNoaWxkIHR3ZWVucy5cblxuICBpZiAodHdlZW4uX2Zyb20pIHR3ZWVuLnJhdGlvID0gMTtcblxuICBpZiAoIXRsIHx8IGtleWZyYW1lcyAmJiAhdmFycy5zdGFnZ2VyKSB7XG4gICAgLy9pZiB0aGVyZSdzIGFuIGludGVybmFsIHRpbWVsaW5lLCBza2lwIGFsbCB0aGUgcGFyc2luZyBiZWNhdXNlIHdlIHBhc3NlZCB0aGF0IHRhc2sgZG93biB0aGUgY2hhaW4uXG4gICAgaGFybmVzcyA9IHRhcmdldHNbMF0gPyBfZ2V0Q2FjaGUodGFyZ2V0c1swXSkuaGFybmVzcyA6IDA7XG4gICAgaGFybmVzc1ZhcnMgPSBoYXJuZXNzICYmIHZhcnNbaGFybmVzcy5wcm9wXTsgLy9zb21lb25lIG1heSBuZWVkIHRvIHNwZWNpZnkgQ1NTLXNwZWNpZmljIHZhbHVlcyBBTkQgbm9uLUNTUyB2YWx1ZXMsIGxpa2UgaWYgdGhlIGVsZW1lbnQgaGFzIGFuIFwieFwiIHByb3BlcnR5IHBsdXMgaXQncyBhIHN0YW5kYXJkIERPTSBlbGVtZW50LiBXZSBhbGxvdyBwZW9wbGUgdG8gZGlzdGluZ3Vpc2ggYnkgd3JhcHBpbmcgcGx1Z2luLXNwZWNpZmljIHN0dWZmIGluIGEgY3NzOnt9IG9iamVjdCBmb3IgZXhhbXBsZS5cblxuICAgIGNsZWFuVmFycyA9IF9jb3B5RXhjbHVkaW5nKHZhcnMsIF9yZXNlcnZlZFByb3BzKTtcblxuICAgIGlmIChwcmV2U3RhcnRBdCkge1xuICAgICAgcHJldlN0YXJ0QXQuX3pUaW1lIDwgMCAmJiBwcmV2U3RhcnRBdC5wcm9ncmVzcygxKTsgLy8gaW4gY2FzZSBpdCdzIGEgbGF6eSBzdGFydEF0IHRoYXQgaGFzbid0IHJlbmRlcmVkIHlldC5cblxuICAgICAgdGltZSA8IDAgJiYgcnVuQmFja3dhcmRzICYmIGltbWVkaWF0ZVJlbmRlciAmJiAhYXV0b1JldmVydCA/IHByZXZTdGFydEF0LnJlbmRlcigtMSwgdHJ1ZSkgOiBwcmV2U3RhcnRBdC5yZXZlcnQocnVuQmFja3dhcmRzICYmIGR1ciA/IF9yZXZlcnRDb25maWdOb0tpbGwgOiBfc3RhcnRBdFJldmVydENvbmZpZyk7IC8vIGlmIGl0J3MgYSBcInN0YXJ0QXRcIiAobm90IFwiZnJvbSgpXCIgb3IgcnVuQmFja3dhcmRzOiB0cnVlKSwgd2Ugb25seSBuZWVkIHRvIGRvIGEgc2hhbGxvdyByZXZlcnQgKGtlZXAgdHJhbnNmb3JtcyBjYWNoZWQgaW4gQ1NTUGx1Z2luKVxuICAgICAgLy8gZG9uJ3QganVzdCBfcmVtb3ZlRnJvbVBhcmVudChwcmV2U3RhcnRBdC5yZW5kZXIoLTEsIHRydWUpKSBiZWNhdXNlIHRoYXQnbGwgbGVhdmUgaW5saW5lIHN0eWxlcy4gV2UncmUgY3JlYXRpbmcgYSBuZXcgX3N0YXJ0QXQgZm9yIFwic3RhcnRBdFwiIHR3ZWVucyB0aGF0IHJlLWNhcHR1cmUgdGhpbmdzIHRvIGVuc3VyZSB0aGF0IGlmIHRoZSBwcmUtdHdlZW4gdmFsdWVzIGNoYW5nZWQgc2luY2UgdGhlIHR3ZWVuIHdhcyBjcmVhdGVkLCB0aGV5J3JlIHJlY29yZGVkLlxuXG4gICAgICBwcmV2U3RhcnRBdC5fbGF6eSA9IDA7XG4gICAgfVxuXG4gICAgaWYgKHN0YXJ0QXQpIHtcbiAgICAgIF9yZW1vdmVGcm9tUGFyZW50KHR3ZWVuLl9zdGFydEF0ID0gVHdlZW4uc2V0KHRhcmdldHMsIF9zZXREZWZhdWx0cyh7XG4gICAgICAgIGRhdGE6IFwiaXNTdGFydFwiLFxuICAgICAgICBvdmVyd3JpdGU6IGZhbHNlLFxuICAgICAgICBwYXJlbnQ6IHBhcmVudCxcbiAgICAgICAgaW1tZWRpYXRlUmVuZGVyOiB0cnVlLFxuICAgICAgICBsYXp5OiAhcHJldlN0YXJ0QXQgJiYgX2lzTm90RmFsc2UobGF6eSksXG4gICAgICAgIHN0YXJ0QXQ6IG51bGwsXG4gICAgICAgIGRlbGF5OiAwLFxuICAgICAgICBvblVwZGF0ZTogb25VcGRhdGUgJiYgZnVuY3Rpb24gKCkge1xuICAgICAgICAgIHJldHVybiBfY2FsbGJhY2sodHdlZW4sIFwib25VcGRhdGVcIik7XG4gICAgICAgIH0sXG4gICAgICAgIHN0YWdnZXI6IDBcbiAgICAgIH0sIHN0YXJ0QXQpKSk7IC8vY29weSB0aGUgcHJvcGVydGllcy92YWx1ZXMgaW50byBhIG5ldyBvYmplY3QgdG8gYXZvaWQgY29sbGlzaW9ucywgbGlrZSB2YXIgdG8gPSB7eDowfSwgZnJvbSA9IHt4OjUwMH07IHRpbWVsaW5lLmZyb21UbyhlLCBmcm9tLCB0bykuZnJvbVRvKGUsIHRvLCBmcm9tKTtcblxuXG4gICAgICB0d2Vlbi5fc3RhcnRBdC5fZHAgPSAwOyAvLyBkb24ndCBhbGxvdyBpdCB0byBnZXQgcHV0IGJhY2sgaW50byByb290IHRpbWVsaW5lISBMaWtlIHdoZW4gcmV2ZXJ0KCkgaXMgY2FsbGVkIGFuZCB0b3RhbFRpbWUoKSBnZXRzIHNldC5cblxuICAgICAgdHdlZW4uX3N0YXJ0QXQuX3NhdCA9IHR3ZWVuOyAvLyB1c2VkIGluIGdsb2JhbFRpbWUoKS4gX3NhdCBzdGFuZHMgZm9yIF9zdGFydEF0VHdlZW5cblxuICAgICAgdGltZSA8IDAgJiYgKF9yZXZlcnRpbmcgfHwgIWltbWVkaWF0ZVJlbmRlciAmJiAhYXV0b1JldmVydCkgJiYgdHdlZW4uX3N0YXJ0QXQucmV2ZXJ0KF9yZXZlcnRDb25maWdOb0tpbGwpOyAvLyByYXJlIGVkZ2UgY2FzZSwgbGlrZSBpZiBhIHJlbmRlciBpcyBmb3JjZWQgaW4gdGhlIG5lZ2F0aXZlIGRpcmVjdGlvbiBvZiBhIG5vbi1pbml0dGVkIHR3ZWVuLlxuXG4gICAgICBpZiAoaW1tZWRpYXRlUmVuZGVyKSB7XG4gICAgICAgIGlmIChkdXIgJiYgdGltZSA8PSAwICYmIHRUaW1lIDw9IDApIHtcbiAgICAgICAgICAvLyBjaGVjayB0VGltZSBoZXJlIGJlY2F1c2UgaW4gdGhlIGNhc2Ugb2YgYSB5b3lvIHR3ZWVuIHdob3NlIHBsYXloZWFkIGdldHMgcHVzaGVkIHRvIHRoZSBlbmQgbGlrZSB0d2Vlbi5wcm9ncmVzcygxKSwgd2Ugc2hvdWxkIGFsbG93IGl0IHRocm91Z2ggc28gdGhhdCB0aGUgb25Db21wbGV0ZSBnZXRzIGZpcmVkIHByb3Blcmx5LlxuICAgICAgICAgIHRpbWUgJiYgKHR3ZWVuLl96VGltZSA9IHRpbWUpO1xuICAgICAgICAgIHJldHVybjsgLy93ZSBza2lwIGluaXRpYWxpemF0aW9uIGhlcmUgc28gdGhhdCBvdmVyd3JpdGluZyBkb2Vzbid0IG9jY3VyIHVudGlsIHRoZSB0d2VlbiBhY3R1YWxseSBiZWdpbnMuIE90aGVyd2lzZSwgaWYgeW91IGNyZWF0ZSBzZXZlcmFsIGltbWVkaWF0ZVJlbmRlcjp0cnVlIHR3ZWVucyBvZiB0aGUgc2FtZSB0YXJnZXQvcHJvcGVydGllcyB0byBkcm9wIGludG8gYSBUaW1lbGluZSwgdGhlIGxhc3Qgb25lIGNyZWF0ZWQgd291bGQgb3ZlcndyaXRlIHRoZSBmaXJzdCBvbmVzIGJlY2F1c2UgdGhleSBkaWRuJ3QgZ2V0IHBsYWNlZCBpbnRvIHRoZSB0aW1lbGluZSB5ZXQgYmVmb3JlIHRoZSBmaXJzdCByZW5kZXIgb2NjdXJzIGFuZCBraWNrcyBpbiBvdmVyd3JpdGluZy5cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAocnVuQmFja3dhcmRzICYmIGR1cikge1xuICAgICAgLy8gZnJvbSgpIHR3ZWVucyBtdXN0IGJlIGhhbmRsZWQgdW5pcXVlbHk6IHRoZWlyIGJlZ2lubmluZyB2YWx1ZXMgbXVzdCBiZSByZW5kZXJlZCBidXQgd2UgZG9uJ3Qgd2FudCBvdmVyd3JpdGluZyB0byBvY2N1ciB5ZXQgKHdoZW4gdGltZSBpcyBzdGlsbCAwKS4gV2FpdCB1bnRpbCB0aGUgdHdlZW4gYWN0dWFsbHkgYmVnaW5zIGJlZm9yZSBkb2luZyBhbGwgdGhlIHJvdXRpbmVzIGxpa2Ugb3ZlcndyaXRpbmcuIEF0IHRoYXQgdGltZSwgd2Ugc2hvdWxkIHJlbmRlciBhdCB0aGUgRU5EIG9mIHRoZSB0d2VlbiB0byBlbnN1cmUgdGhhdCB0aGluZ3MgaW5pdGlhbGl6ZSBjb3JyZWN0bHkgKHJlbWVtYmVyLCBmcm9tKCkgdHdlZW5zIGdvIGJhY2t3YXJkcylcbiAgICAgIGlmICghcHJldlN0YXJ0QXQpIHtcbiAgICAgICAgdGltZSAmJiAoaW1tZWRpYXRlUmVuZGVyID0gZmFsc2UpOyAvL2luIHJhcmUgY2FzZXMgKGxpa2UgaWYgYSBmcm9tKCkgdHdlZW4gcnVucyBhbmQgdGhlbiBpcyBpbnZhbGlkYXRlKCktZWQpLCBpbW1lZGlhdGVSZW5kZXIgY291bGQgYmUgdHJ1ZSBidXQgdGhlIGluaXRpYWwgZm9yY2VkLXJlbmRlciBnZXRzIHNraXBwZWQsIHNvIHRoZXJlJ3Mgbm8gbmVlZCB0byBmb3JjZSB0aGUgcmVuZGVyIGluIHRoaXMgY29udGV4dCB3aGVuIHRoZSBfdGltZSBpcyBncmVhdGVyIHRoYW4gMFxuXG4gICAgICAgIHAgPSBfc2V0RGVmYXVsdHMoe1xuICAgICAgICAgIG92ZXJ3cml0ZTogZmFsc2UsXG4gICAgICAgICAgZGF0YTogXCJpc0Zyb21TdGFydFwiLFxuICAgICAgICAgIC8vd2UgdGFnIHRoZSB0d2VlbiB3aXRoIGFzIFwiaXNGcm9tU3RhcnRcIiBzbyB0aGF0IGlmIFtpbnNpZGUgYSBwbHVnaW5dIHdlIG5lZWQgdG8gb25seSBkbyBzb21ldGhpbmcgYXQgdGhlIHZlcnkgRU5EIG9mIGEgdHdlZW4sIHdlIGhhdmUgYSB3YXkgb2YgaWRlbnRpZnlpbmcgdGhpcyB0d2VlbiBhcyBtZXJlbHkgdGhlIG9uZSB0aGF0J3Mgc2V0dGluZyB0aGUgYmVnaW5uaW5nIHZhbHVlcyBmb3IgYSBcImZyb20oKVwiIHR3ZWVuLiBGb3IgZXhhbXBsZSwgY2xlYXJQcm9wcyBpbiBDU1NQbHVnaW4gc2hvdWxkIG9ubHkgZ2V0IGFwcGxpZWQgYXQgdGhlIHZlcnkgRU5EIG9mIGEgdHdlZW4gYW5kIHdpdGhvdXQgdGhpcyB0YWcsIGZyb20oLi4ue2hlaWdodDoxMDAsIGNsZWFyUHJvcHM6XCJoZWlnaHRcIiwgZGVsYXk6MX0pIHdvdWxkIHdpcGUgdGhlIGhlaWdodCBhdCB0aGUgYmVnaW5uaW5nIG9mIHRoZSB0d2VlbiBhbmQgYWZ0ZXIgMSBzZWNvbmQsIGl0J2Qga2ljayBiYWNrIGluLlxuICAgICAgICAgIGxhenk6IGltbWVkaWF0ZVJlbmRlciAmJiAhcHJldlN0YXJ0QXQgJiYgX2lzTm90RmFsc2UobGF6eSksXG4gICAgICAgICAgaW1tZWRpYXRlUmVuZGVyOiBpbW1lZGlhdGVSZW5kZXIsXG4gICAgICAgICAgLy96ZXJvLWR1cmF0aW9uIHR3ZWVucyByZW5kZXIgaW1tZWRpYXRlbHkgYnkgZGVmYXVsdCwgYnV0IGlmIHdlJ3JlIG5vdCBzcGVjaWZpY2FsbHkgaW5zdHJ1Y3RlZCB0byByZW5kZXIgdGhpcyB0d2VlbiBpbW1lZGlhdGVseSwgd2Ugc2hvdWxkIHNraXAgdGhpcyBhbmQgbWVyZWx5IF9pbml0KCkgdG8gcmVjb3JkIHRoZSBzdGFydGluZyB2YWx1ZXMgKHJlbmRlcmluZyB0aGVtIGltbWVkaWF0ZWx5IHdvdWxkIHB1c2ggdGhlbSB0byBjb21wbGV0aW9uIHdoaWNoIGlzIHdhc3RlZnVsIGluIHRoYXQgY2FzZSAtIHdlJ2QgaGF2ZSB0byByZW5kZXIoLTEpIGltbWVkaWF0ZWx5IGFmdGVyKVxuICAgICAgICAgIHN0YWdnZXI6IDAsXG4gICAgICAgICAgcGFyZW50OiBwYXJlbnQgLy9lbnN1cmVzIHRoYXQgbmVzdGVkIHR3ZWVucyB0aGF0IGhhZCBhIHN0YWdnZXIgYXJlIGhhbmRsZWQgcHJvcGVybHksIGxpa2UgZ3NhcC5mcm9tKFwiLmNsYXNzXCIsIHt5OiBnc2FwLnV0aWxzLndyYXAoWy0xMDAsMTAwXSksIHN0YWdnZXI6IDAuNX0pXG5cbiAgICAgICAgfSwgY2xlYW5WYXJzKTtcbiAgICAgICAgaGFybmVzc1ZhcnMgJiYgKHBbaGFybmVzcy5wcm9wXSA9IGhhcm5lc3NWYXJzKTsgLy8gaW4gY2FzZSBzb21lb25lIGRvZXMgc29tZXRoaW5nIGxpa2UgLmZyb20oLi4uLCB7Y3NzOnt9fSlcblxuICAgICAgICBfcmVtb3ZlRnJvbVBhcmVudCh0d2Vlbi5fc3RhcnRBdCA9IFR3ZWVuLnNldCh0YXJnZXRzLCBwKSk7XG5cbiAgICAgICAgdHdlZW4uX3N0YXJ0QXQuX2RwID0gMDsgLy8gZG9uJ3QgYWxsb3cgaXQgdG8gZ2V0IHB1dCBiYWNrIGludG8gcm9vdCB0aW1lbGluZSFcblxuICAgICAgICB0d2Vlbi5fc3RhcnRBdC5fc2F0ID0gdHdlZW47IC8vIHVzZWQgaW4gZ2xvYmFsVGltZSgpXG5cbiAgICAgICAgdGltZSA8IDAgJiYgKF9yZXZlcnRpbmcgPyB0d2Vlbi5fc3RhcnRBdC5yZXZlcnQoX3JldmVydENvbmZpZ05vS2lsbCkgOiB0d2Vlbi5fc3RhcnRBdC5yZW5kZXIoLTEsIHRydWUpKTtcbiAgICAgICAgdHdlZW4uX3pUaW1lID0gdGltZTtcblxuICAgICAgICBpZiAoIWltbWVkaWF0ZVJlbmRlcikge1xuICAgICAgICAgIF9pbml0VHdlZW4odHdlZW4uX3N0YXJ0QXQsIF90aW55TnVtLCBfdGlueU51bSk7IC8vZW5zdXJlcyB0aGF0IHRoZSBpbml0aWFsIHZhbHVlcyBhcmUgcmVjb3JkZWRcblxuICAgICAgICB9IGVsc2UgaWYgKCF0aW1lKSB7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdHdlZW4uX3B0ID0gdHdlZW4uX3B0Q2FjaGUgPSAwO1xuICAgIGxhenkgPSBkdXIgJiYgX2lzTm90RmFsc2UobGF6eSkgfHwgbGF6eSAmJiAhZHVyO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IHRhcmdldHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIHRhcmdldCA9IHRhcmdldHNbaV07XG4gICAgICBnc0RhdGEgPSB0YXJnZXQuX2dzYXAgfHwgX2hhcm5lc3ModGFyZ2V0cylbaV0uX2dzYXA7XG4gICAgICB0d2Vlbi5fcHRMb29rdXBbaV0gPSBwdExvb2t1cCA9IHt9O1xuICAgICAgX2xhenlMb29rdXBbZ3NEYXRhLmlkXSAmJiBfbGF6eVR3ZWVucy5sZW5ndGggJiYgX2xhenlSZW5kZXIoKTsgLy9pZiBvdGhlciB0d2VlbnMgb2YgdGhlIHNhbWUgdGFyZ2V0IGhhdmUgcmVjZW50bHkgaW5pdHRlZCBidXQgaGF2ZW4ndCByZW5kZXJlZCB5ZXQsIHdlJ3ZlIGdvdCB0byBmb3JjZSB0aGUgcmVuZGVyIHNvIHRoYXQgdGhlIHN0YXJ0aW5nIHZhbHVlcyBhcmUgY29ycmVjdCAoaW1hZ2luZSBwb3B1bGF0aW5nIGEgdGltZWxpbmUgd2l0aCBhIGJ1bmNoIG9mIHNlcXVlbnRpYWwgdHdlZW5zIGFuZCB0aGVuIGp1bXBpbmcgdG8gdGhlIGVuZClcblxuICAgICAgaW5kZXggPSBmdWxsVGFyZ2V0cyA9PT0gdGFyZ2V0cyA/IGkgOiBmdWxsVGFyZ2V0cy5pbmRleE9mKHRhcmdldCk7XG5cbiAgICAgIGlmIChoYXJuZXNzICYmIChwbHVnaW4gPSBuZXcgaGFybmVzcygpKS5pbml0KHRhcmdldCwgaGFybmVzc1ZhcnMgfHwgY2xlYW5WYXJzLCB0d2VlbiwgaW5kZXgsIGZ1bGxUYXJnZXRzKSAhPT0gZmFsc2UpIHtcbiAgICAgICAgdHdlZW4uX3B0ID0gcHQgPSBuZXcgUHJvcFR3ZWVuKHR3ZWVuLl9wdCwgdGFyZ2V0LCBwbHVnaW4ubmFtZSwgMCwgMSwgcGx1Z2luLnJlbmRlciwgcGx1Z2luLCAwLCBwbHVnaW4ucHJpb3JpdHkpO1xuXG4gICAgICAgIHBsdWdpbi5fcHJvcHMuZm9yRWFjaChmdW5jdGlvbiAobmFtZSkge1xuICAgICAgICAgIHB0TG9va3VwW25hbWVdID0gcHQ7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHBsdWdpbi5wcmlvcml0eSAmJiAoaGFzUHJpb3JpdHkgPSAxKTtcbiAgICAgIH1cblxuICAgICAgaWYgKCFoYXJuZXNzIHx8IGhhcm5lc3NWYXJzKSB7XG4gICAgICAgIGZvciAocCBpbiBjbGVhblZhcnMpIHtcbiAgICAgICAgICBpZiAoX3BsdWdpbnNbcF0gJiYgKHBsdWdpbiA9IF9jaGVja1BsdWdpbihwLCBjbGVhblZhcnMsIHR3ZWVuLCBpbmRleCwgdGFyZ2V0LCBmdWxsVGFyZ2V0cykpKSB7XG4gICAgICAgICAgICBwbHVnaW4ucHJpb3JpdHkgJiYgKGhhc1ByaW9yaXR5ID0gMSk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHB0TG9va3VwW3BdID0gcHQgPSBfYWRkUHJvcFR3ZWVuLmNhbGwodHdlZW4sIHRhcmdldCwgcCwgXCJnZXRcIiwgY2xlYW5WYXJzW3BdLCBpbmRleCwgZnVsbFRhcmdldHMsIDAsIHZhcnMuc3RyaW5nRmlsdGVyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgdHdlZW4uX29wICYmIHR3ZWVuLl9vcFtpXSAmJiB0d2Vlbi5raWxsKHRhcmdldCwgdHdlZW4uX29wW2ldKTtcblxuICAgICAgaWYgKGF1dG9PdmVyd3JpdGUgJiYgdHdlZW4uX3B0KSB7XG4gICAgICAgIF9vdmVyd3JpdGluZ1R3ZWVuID0gdHdlZW47XG5cbiAgICAgICAgX2dsb2JhbFRpbWVsaW5lLmtpbGxUd2VlbnNPZih0YXJnZXQsIHB0TG9va3VwLCB0d2Vlbi5nbG9iYWxUaW1lKHRpbWUpKTsgLy8gbWFrZSBzdXJlIHRoZSBvdmVyd3JpdGluZyBkb2Vzbid0IG92ZXJ3cml0ZSBUSElTIHR3ZWVuISEhXG5cblxuICAgICAgICBvdmVyd3JpdHRlbiA9ICF0d2Vlbi5wYXJlbnQ7XG4gICAgICAgIF9vdmVyd3JpdGluZ1R3ZWVuID0gMDtcbiAgICAgIH1cblxuICAgICAgdHdlZW4uX3B0ICYmIGxhenkgJiYgKF9sYXp5TG9va3VwW2dzRGF0YS5pZF0gPSAxKTtcbiAgICB9XG5cbiAgICBoYXNQcmlvcml0eSAmJiBfc29ydFByb3BUd2VlbnNCeVByaW9yaXR5KHR3ZWVuKTtcbiAgICB0d2Vlbi5fb25Jbml0ICYmIHR3ZWVuLl9vbkluaXQodHdlZW4pOyAvL3BsdWdpbnMgbGlrZSBSb3VuZFByb3BzIG11c3Qgd2FpdCB1bnRpbCBBTEwgb2YgdGhlIFByb3BUd2VlbnMgYXJlIGluc3RhbnRpYXRlZC4gSW4gdGhlIHBsdWdpbidzIGluaXQoKSBmdW5jdGlvbiwgaXQgc2V0cyB0aGUgX29uSW5pdCBvbiB0aGUgdHdlZW4gaW5zdGFuY2UuIE1heSBub3QgYmUgcHJldHR5L2ludHVpdGl2ZSwgYnV0IGl0J3MgZmFzdCBhbmQga2VlcHMgZmlsZSBzaXplIGRvd24uXG4gIH1cblxuICB0d2Vlbi5fb25VcGRhdGUgPSBvblVwZGF0ZTtcbiAgdHdlZW4uX2luaXR0ZWQgPSAoIXR3ZWVuLl9vcCB8fCB0d2Vlbi5fcHQpICYmICFvdmVyd3JpdHRlbjsgLy8gaWYgb3ZlcndyaXR0ZW5Qcm9wcyByZXN1bHRlZCBpbiB0aGUgZW50aXJlIHR3ZWVuIGJlaW5nIGtpbGxlZCwgZG8gTk9UIGZsYWcgaXQgYXMgaW5pdHRlZCBvciBlbHNlIGl0IG1heSByZW5kZXIgZm9yIG9uZSB0aWNrLlxuXG4gIGtleWZyYW1lcyAmJiB0aW1lIDw9IDAgJiYgdGwucmVuZGVyKF9iaWdOdW0sIHRydWUsIHRydWUpOyAvLyBpZiB0aGVyZSdzIGEgMCUga2V5ZnJhbWUsIGl0J2xsIHJlbmRlciBpbiB0aGUgXCJiZWZvcmVcIiBzdGF0ZSBmb3IgYW55IHN0YWdnZXJlZC9kZWxheWVkIGFuaW1hdGlvbnMgdGh1cyB3aGVuIHRoZSBmb2xsb3dpbmcgdHdlZW4gaW5pdGlhbGl6ZXMsIGl0J2xsIHVzZSB0aGUgXCJiZWZvcmVcIiBzdGF0ZSBpbnN0ZWFkIG9mIHRoZSBcImFmdGVyXCIgc3RhdGUgYXMgdGhlIGluaXRpYWwgdmFsdWVzLlxufSxcbiAgICBfdXBkYXRlUHJvcFR3ZWVucyA9IGZ1bmN0aW9uIF91cGRhdGVQcm9wVHdlZW5zKHR3ZWVuLCBwcm9wZXJ0eSwgdmFsdWUsIHN0YXJ0LCBzdGFydElzUmVsYXRpdmUsIHJhdGlvLCB0aW1lLCBza2lwUmVjdXJzaW9uKSB7XG4gIHZhciBwdENhY2hlID0gKHR3ZWVuLl9wdCAmJiB0d2Vlbi5fcHRDYWNoZSB8fCAodHdlZW4uX3B0Q2FjaGUgPSB7fSkpW3Byb3BlcnR5XSxcbiAgICAgIHB0LFxuICAgICAgcm9vdFBULFxuICAgICAgbG9va3VwLFxuICAgICAgaTtcblxuICBpZiAoIXB0Q2FjaGUpIHtcbiAgICBwdENhY2hlID0gdHdlZW4uX3B0Q2FjaGVbcHJvcGVydHldID0gW107XG4gICAgbG9va3VwID0gdHdlZW4uX3B0TG9va3VwO1xuICAgIGkgPSB0d2Vlbi5fdGFyZ2V0cy5sZW5ndGg7XG5cbiAgICB3aGlsZSAoaS0tKSB7XG4gICAgICBwdCA9IGxvb2t1cFtpXVtwcm9wZXJ0eV07XG5cbiAgICAgIGlmIChwdCAmJiBwdC5kICYmIHB0LmQuX3B0KSB7XG4gICAgICAgIC8vIGl0J3MgYSBwbHVnaW4sIHNvIGZpbmQgdGhlIG5lc3RlZCBQcm9wVHdlZW5cbiAgICAgICAgcHQgPSBwdC5kLl9wdDtcblxuICAgICAgICB3aGlsZSAocHQgJiYgcHQucCAhPT0gcHJvcGVydHkgJiYgcHQuZnAgIT09IHByb3BlcnR5KSB7XG4gICAgICAgICAgLy8gXCJmcFwiIGlzIGZ1bmN0aW9uUGFyYW0gZm9yIHRoaW5ncyBsaWtlIHNldHRpbmcgQ1NTIHZhcmlhYmxlcyB3aGljaCByZXF1aXJlIC5zZXRQcm9wZXJ0eShcIi0tdmFyLW5hbWVcIiwgdmFsdWUpXG4gICAgICAgICAgcHQgPSBwdC5fbmV4dDtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoIXB0KSB7XG4gICAgICAgIC8vIHRoZXJlIGlzIG5vIFByb3BUd2VlbiBhc3NvY2lhdGVkIHdpdGggdGhhdCBwcm9wZXJ0eSwgc28gd2UgbXVzdCBGT1JDRSBvbmUgdG8gYmUgY3JlYXRlZCBhbmQgZGl0Y2ggb3V0IG9mIHRoaXNcbiAgICAgICAgLy8gaWYgdGhlIHR3ZWVuIGhhcyBvdGhlciBwcm9wZXJ0aWVzIHRoYXQgYWxyZWFkeSByZW5kZXJlZCBhdCBuZXcgcG9zaXRpb25zLCB3ZSdkIG5vcm1hbGx5IGhhdmUgdG8gcmV3aW5kIHRvIHB1dCB0aGVtIGJhY2sgbGlrZSB0d2Vlbi5yZW5kZXIoMCwgdHJ1ZSkgYmVmb3JlIGZvcmNpbmcgYW4gX2luaXRUd2VlbigpLCBidXQgdGhhdCBjYW4gY3JlYXRlIGFub3RoZXIgZWRnZSBjYXNlIGxpa2UgdHdlZW5pbmcgYSB0aW1lbGluZSdzIHByb2dyZXNzIHdvdWxkIHRyaWdnZXIgb25VcGRhdGVzIHRvIGZpcmUgd2hpY2ggY291bGQgbW92ZSBvdGhlciB0aGluZ3MgYXJvdW5kLiBJdCdzIGJldHRlciB0byBqdXN0IGluZm9ybSB1c2VycyB0aGF0IC5yZXNldFRvKCkgc2hvdWxkIE9OTFkgYmUgdXNlZCBmb3IgdHdlZW5zIHRoYXQgYWxyZWFkeSBoYXZlIHRoYXQgcHJvcGVydHkuIEZvciBleGFtcGxlLCB5b3UgY2FuJ3QgZ3NhcC50byguLi57IHk6IDAgfSkgYW5kIHRoZW4gdHdlZW4ucmVzdFRvKFwieFwiLCAyMDApIGZvciBleGFtcGxlLlxuICAgICAgICBfZm9yY2VBbGxQcm9wVHdlZW5zID0gMTsgLy8gb3RoZXJ3aXNlLCB3aGVuIHdlIF9hZGRQcm9wVHdlZW4oKSBhbmQgaXQgZmluZHMgbm8gY2hhbmdlIGJldHdlZW4gdGhlIHN0YXJ0IGFuZCBlbmQgdmFsdWVzLCBpdCBza2lwcyBjcmVhdGluZyBhIFByb3BUd2VlbiAoZm9yIGVmZmljaWVuY3kuLi53aHkgdHdlZW4gd2hlbiB0aGVyZSdzIG5vIGRpZmZlcmVuY2U/KSBidXQgaW4gdGhpcyBjYXNlIHdlIE5FRUQgdGhhdCBQcm9wVHdlZW4gY3JlYXRlZCBzbyB3ZSBjYW4gZWRpdCBpdC5cblxuICAgICAgICB0d2Vlbi52YXJzW3Byb3BlcnR5XSA9IFwiKz0wXCI7XG5cbiAgICAgICAgX2luaXRUd2Vlbih0d2VlbiwgdGltZSk7XG5cbiAgICAgICAgX2ZvcmNlQWxsUHJvcFR3ZWVucyA9IDA7XG4gICAgICAgIHJldHVybiBza2lwUmVjdXJzaW9uID8gX3dhcm4ocHJvcGVydHkgKyBcIiBub3QgZWxpZ2libGUgZm9yIHJlc2V0LiBUcnkgc3BsaXR0aW5nIGludG8gaW5kaXZpZHVhbCBwcm9wZXJ0aWVzXCIpIDogMTsgLy8gaWYgc29tZW9uZSB0cmllcyB0byBkbyBhIHF1aWNrVG8oKSBvbiBhIHNwZWNpYWwgcHJvcGVydHkgbGlrZSBib3JkZXJSYWRpdXMgd2hpY2ggbXVzdCBnZXQgc3BsaXQgaW50byA0IGRpZmZlcmVudCBwcm9wZXJ0aWVzLCB0aGF0J3Mgbm90IGVsaWdpYmxlIGZvciAucmVzZXRUbygpLlxuICAgICAgfVxuXG4gICAgICBwdENhY2hlLnB1c2gocHQpO1xuICAgIH1cbiAgfVxuXG4gIGkgPSBwdENhY2hlLmxlbmd0aDtcblxuICB3aGlsZSAoaS0tKSB7XG4gICAgcm9vdFBUID0gcHRDYWNoZVtpXTtcbiAgICBwdCA9IHJvb3RQVC5fcHQgfHwgcm9vdFBUOyAvLyBjb21wbGV4IHZhbHVlcyBtYXkgaGF2ZSBuZXN0ZWQgUHJvcFR3ZWVucy4gV2Ugb25seSBhY2NvbW1vZGF0ZSB0aGUgRklSU1QgdmFsdWUuXG5cbiAgICBwdC5zID0gKHN0YXJ0IHx8IHN0YXJ0ID09PSAwKSAmJiAhc3RhcnRJc1JlbGF0aXZlID8gc3RhcnQgOiBwdC5zICsgKHN0YXJ0IHx8IDApICsgcmF0aW8gKiBwdC5jO1xuICAgIHB0LmMgPSB2YWx1ZSAtIHB0LnM7XG4gICAgcm9vdFBULmUgJiYgKHJvb3RQVC5lID0gX3JvdW5kKHZhbHVlKSArIGdldFVuaXQocm9vdFBULmUpKTsgLy8gbWFpbmx5IGZvciBDU1NQbHVnaW4gKGVuZCB2YWx1ZSlcblxuICAgIHJvb3RQVC5iICYmIChyb290UFQuYiA9IHB0LnMgKyBnZXRVbml0KHJvb3RQVC5iKSk7IC8vIChiZWdpbm5pbmcgdmFsdWUpXG4gIH1cbn0sXG4gICAgX2FkZEFsaWFzZXNUb1ZhcnMgPSBmdW5jdGlvbiBfYWRkQWxpYXNlc1RvVmFycyh0YXJnZXRzLCB2YXJzKSB7XG4gIHZhciBoYXJuZXNzID0gdGFyZ2V0c1swXSA/IF9nZXRDYWNoZSh0YXJnZXRzWzBdKS5oYXJuZXNzIDogMCxcbiAgICAgIHByb3BlcnR5QWxpYXNlcyA9IGhhcm5lc3MgJiYgaGFybmVzcy5hbGlhc2VzLFxuICAgICAgY29weSxcbiAgICAgIHAsXG4gICAgICBpLFxuICAgICAgYWxpYXNlcztcblxuICBpZiAoIXByb3BlcnR5QWxpYXNlcykge1xuICAgIHJldHVybiB2YXJzO1xuICB9XG5cbiAgY29weSA9IF9tZXJnZSh7fSwgdmFycyk7XG5cbiAgZm9yIChwIGluIHByb3BlcnR5QWxpYXNlcykge1xuICAgIGlmIChwIGluIGNvcHkpIHtcbiAgICAgIGFsaWFzZXMgPSBwcm9wZXJ0eUFsaWFzZXNbcF0uc3BsaXQoXCIsXCIpO1xuICAgICAgaSA9IGFsaWFzZXMubGVuZ3RoO1xuXG4gICAgICB3aGlsZSAoaS0tKSB7XG4gICAgICAgIGNvcHlbYWxpYXNlc1tpXV0gPSBjb3B5W3BdO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiBjb3B5O1xufSxcbiAgICAvLyBwYXJzZXMgbXVsdGlwbGUgZm9ybWF0cywgbGlrZSB7XCIwJVwiOiB7eDogMTAwfSwge1wiNTAlXCI6IHt4OiAtMjB9fSBhbmQgeyB4OiB7XCIwJVwiOiAxMDAsIFwiNTAlXCI6IC0yMH0gfSwgYW5kIGFuIFwiZWFzZVwiIGNhbiBiZSBzZXQgb24gYW55IG9iamVjdC4gV2UgcG9wdWxhdGUgYW4gXCJhbGxQcm9wc1wiIG9iamVjdCB3aXRoIGFuIEFycmF5IGZvciBlYWNoIHByb3BlcnR5LCBsaWtlIHt4OiBbe30sIHt9XSwgeTpbe30sIHt9XX0gd2l0aCBkYXRhIGZvciBlYWNoIHByb3BlcnR5IHR3ZWVuLiBUaGUgb2JqZWN0cyBoYXZlIGEgXCJ0XCIgKHRpbWUpLCBcInZcIiwgKHZhbHVlKSwgYW5kIFwiZVwiIChlYXNlKSBwcm9wZXJ0eS4gVGhpcyBhbGxvd3MgdXMgdG8gcGllY2UgdG9nZXRoZXIgYSB0aW1lbGluZSBsYXRlci5cbl9wYXJzZUtleWZyYW1lID0gZnVuY3Rpb24gX3BhcnNlS2V5ZnJhbWUocHJvcCwgb2JqLCBhbGxQcm9wcywgZWFzZUVhY2gpIHtcbiAgdmFyIGVhc2UgPSBvYmouZWFzZSB8fCBlYXNlRWFjaCB8fCBcInBvd2VyMS5pbk91dFwiLFxuICAgICAgcCxcbiAgICAgIGE7XG5cbiAgaWYgKF9pc0FycmF5KG9iaikpIHtcbiAgICBhID0gYWxsUHJvcHNbcHJvcF0gfHwgKGFsbFByb3BzW3Byb3BdID0gW10pOyAvLyB0ID0gdGltZSAob3V0IG9mIDEwMCksIHYgPSB2YWx1ZSwgZSA9IGVhc2VcblxuICAgIG9iai5mb3JFYWNoKGZ1bmN0aW9uICh2YWx1ZSwgaSkge1xuICAgICAgcmV0dXJuIGEucHVzaCh7XG4gICAgICAgIHQ6IGkgLyAob2JqLmxlbmd0aCAtIDEpICogMTAwLFxuICAgICAgICB2OiB2YWx1ZSxcbiAgICAgICAgZTogZWFzZVxuICAgICAgfSk7XG4gICAgfSk7XG4gIH0gZWxzZSB7XG4gICAgZm9yIChwIGluIG9iaikge1xuICAgICAgYSA9IGFsbFByb3BzW3BdIHx8IChhbGxQcm9wc1twXSA9IFtdKTtcbiAgICAgIHAgPT09IFwiZWFzZVwiIHx8IGEucHVzaCh7XG4gICAgICAgIHQ6IHBhcnNlRmxvYXQocHJvcCksXG4gICAgICAgIHY6IG9ialtwXSxcbiAgICAgICAgZTogZWFzZVxuICAgICAgfSk7XG4gICAgfVxuICB9XG59LFxuICAgIF9wYXJzZUZ1bmNPclN0cmluZyA9IGZ1bmN0aW9uIF9wYXJzZUZ1bmNPclN0cmluZyh2YWx1ZSwgdHdlZW4sIGksIHRhcmdldCwgdGFyZ2V0cykge1xuICByZXR1cm4gX2lzRnVuY3Rpb24odmFsdWUpID8gdmFsdWUuY2FsbCh0d2VlbiwgaSwgdGFyZ2V0LCB0YXJnZXRzKSA6IF9pc1N0cmluZyh2YWx1ZSkgJiYgfnZhbHVlLmluZGV4T2YoXCJyYW5kb20oXCIpID8gX3JlcGxhY2VSYW5kb20odmFsdWUpIDogdmFsdWU7XG59LFxuICAgIF9zdGFnZ2VyVHdlZW5Qcm9wcyA9IF9jYWxsYmFja05hbWVzICsgXCJyZXBlYXQscmVwZWF0RGVsYXkseW95byxyZXBlYXRSZWZyZXNoLHlveW9FYXNlLGVhc2VSZXZlcnNlLGF1dG9SZXZlcnRcIixcbiAgICBfc3RhZ2dlclByb3BzVG9Ta2lwID0ge307XG5cbl9mb3JFYWNoTmFtZShfc3RhZ2dlclR3ZWVuUHJvcHMgKyBcIixpZCxzdGFnZ2VyLGRlbGF5LGR1cmF0aW9uLHBhdXNlZCxzY3JvbGxUcmlnZ2VyXCIsIGZ1bmN0aW9uIChuYW1lKSB7XG4gIHJldHVybiBfc3RhZ2dlclByb3BzVG9Ta2lwW25hbWVdID0gMTtcbn0pO1xuXG5fc3RhZ2dlclR3ZWVuUHJvcHMgPSBfc3RhZ2dlclR3ZWVuUHJvcHMuc3BsaXQoXCIsXCIpO1xuLypcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKiBUV0VFTlxuICogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiAqL1xuXG5leHBvcnQgdmFyIFR3ZWVuID0gLyojX19QVVJFX18qL2Z1bmN0aW9uIChfQW5pbWF0aW9uMikge1xuICBfaW5oZXJpdHNMb29zZShUd2VlbiwgX0FuaW1hdGlvbjIpO1xuXG4gIGZ1bmN0aW9uIFR3ZWVuKHRhcmdldHMsIHZhcnMsIHBvc2l0aW9uLCBza2lwSW5oZXJpdCkge1xuICAgIHZhciBfdGhpczM7XG5cbiAgICBpZiAodHlwZW9mIHZhcnMgPT09IFwibnVtYmVyXCIpIHtcbiAgICAgIHBvc2l0aW9uLmR1cmF0aW9uID0gdmFycztcbiAgICAgIHZhcnMgPSBwb3NpdGlvbjtcbiAgICAgIHBvc2l0aW9uID0gbnVsbDtcbiAgICB9XG5cbiAgICBfdGhpczMgPSBfQW5pbWF0aW9uMi5jYWxsKHRoaXMsIHNraXBJbmhlcml0ID8gdmFycyA6IF9pbmhlcml0RGVmYXVsdHModmFycykpIHx8IHRoaXM7XG4gICAgdmFyIF90aGlzMyR2YXJzID0gX3RoaXMzLnZhcnMsXG4gICAgICAgIGR1cmF0aW9uID0gX3RoaXMzJHZhcnMuZHVyYXRpb24sXG4gICAgICAgIGRlbGF5ID0gX3RoaXMzJHZhcnMuZGVsYXksXG4gICAgICAgIGltbWVkaWF0ZVJlbmRlciA9IF90aGlzMyR2YXJzLmltbWVkaWF0ZVJlbmRlcixcbiAgICAgICAgc3RhZ2dlciA9IF90aGlzMyR2YXJzLnN0YWdnZXIsXG4gICAgICAgIG92ZXJ3cml0ZSA9IF90aGlzMyR2YXJzLm92ZXJ3cml0ZSxcbiAgICAgICAga2V5ZnJhbWVzID0gX3RoaXMzJHZhcnMua2V5ZnJhbWVzLFxuICAgICAgICBkZWZhdWx0cyA9IF90aGlzMyR2YXJzLmRlZmF1bHRzLFxuICAgICAgICBzY3JvbGxUcmlnZ2VyID0gX3RoaXMzJHZhcnMuc2Nyb2xsVHJpZ2dlcixcbiAgICAgICAgcGFyZW50ID0gdmFycy5wYXJlbnQgfHwgX2dsb2JhbFRpbWVsaW5lLFxuICAgICAgICBwYXJzZWRUYXJnZXRzID0gKF9pc0FycmF5KHRhcmdldHMpIHx8IF9pc1R5cGVkQXJyYXkodGFyZ2V0cykgPyBfaXNOdW1iZXIodGFyZ2V0c1swXSkgOiBcImxlbmd0aFwiIGluIHZhcnMpID8gW3RhcmdldHNdIDogdG9BcnJheSh0YXJnZXRzKSxcbiAgICAgICAgdGwsXG4gICAgICAgIGksXG4gICAgICAgIGNvcHksXG4gICAgICAgIGwsXG4gICAgICAgIHAsXG4gICAgICAgIGN1clRhcmdldCxcbiAgICAgICAgc3RhZ2dlckZ1bmMsXG4gICAgICAgIHN0YWdnZXJWYXJzVG9NZXJnZTtcbiAgICBfdGhpczMuX3RhcmdldHMgPSBwYXJzZWRUYXJnZXRzLmxlbmd0aCA/IF9oYXJuZXNzKHBhcnNlZFRhcmdldHMpIDogX3dhcm4oXCJHU0FQIHRhcmdldCBcIiArIHRhcmdldHMgKyBcIiBub3QgZm91bmQuIGh0dHBzOi8vZ3NhcC5jb21cIiwgIV9jb25maWcubnVsbFRhcmdldFdhcm4pIHx8IFtdO1xuICAgIF90aGlzMy5fcHRMb29rdXAgPSBbXTsgLy9Qcm9wVHdlZW4gbG9va3VwLiBBbiBhcnJheSBjb250YWluaW5nIGFuIG9iamVjdCBmb3IgZWFjaCB0YXJnZXQsIGhhdmluZyBrZXlzIGZvciBlYWNoIHR3ZWVuaW5nIHByb3BlcnR5XG5cbiAgICBfdGhpczMuX292ZXJ3cml0ZSA9IG92ZXJ3cml0ZTtcblxuICAgIGlmIChrZXlmcmFtZXMgfHwgc3RhZ2dlciB8fCBfaXNGdW5jT3JTdHJpbmcoZHVyYXRpb24pIHx8IF9pc0Z1bmNPclN0cmluZyhkZWxheSkpIHtcbiAgICAgIHZhcnMgPSBfdGhpczMudmFycztcbiAgICAgIHZhciBlYXNlUmV2ZXJzZSA9IHZhcnMuZWFzZVJldmVyc2UgfHwgdmFycy55b3lvRWFzZTtcbiAgICAgIHRsID0gX3RoaXMzLnRpbWVsaW5lID0gbmV3IFRpbWVsaW5lKHtcbiAgICAgICAgZGF0YTogXCJuZXN0ZWRcIixcbiAgICAgICAgZGVmYXVsdHM6IGRlZmF1bHRzIHx8IHt9LFxuICAgICAgICB0YXJnZXRzOiBwYXJlbnQgJiYgcGFyZW50LmRhdGEgPT09IFwibmVzdGVkXCIgPyBwYXJlbnQudmFycy50YXJnZXRzIDogcGFyc2VkVGFyZ2V0c1xuICAgICAgfSk7IC8vIHdlIG5lZWQgdG8gc3RvcmUgdGhlIHRhcmdldHMgYmVjYXVzZSBmb3Igc3RhZ2dlcnMgYW5kIGtleWZyYW1lcywgd2UgZW5kIHVwIGNyZWF0aW5nIGFuIGluZGl2aWR1YWwgdHdlZW4gZm9yIGVhY2ggYnV0IGZ1bmN0aW9uLWJhc2VkIHZhbHVlcyBuZWVkIHRvIGtub3cgdGhlIGluZGV4IGFuZCB0aGUgd2hvbGUgQXJyYXkgb2YgdGFyZ2V0cy5cblxuICAgICAgdGwua2lsbCgpO1xuICAgICAgdGwucGFyZW50ID0gdGwuX2RwID0gX2Fzc2VydFRoaXNJbml0aWFsaXplZChfdGhpczMpO1xuICAgICAgdGwuX3N0YXJ0ID0gMDtcblxuICAgICAgaWYgKHN0YWdnZXIgfHwgX2lzRnVuY09yU3RyaW5nKGR1cmF0aW9uKSB8fCBfaXNGdW5jT3JTdHJpbmcoZGVsYXkpKSB7XG4gICAgICAgIGwgPSBwYXJzZWRUYXJnZXRzLmxlbmd0aDtcbiAgICAgICAgc3RhZ2dlckZ1bmMgPSBzdGFnZ2VyICYmIGRpc3RyaWJ1dGUoc3RhZ2dlcik7XG5cbiAgICAgICAgaWYgKF9pc09iamVjdChzdGFnZ2VyKSkge1xuICAgICAgICAgIC8vdXNlcnMgY2FuIHBhc3MgaW4gY2FsbGJhY2tzIGxpa2Ugb25TdGFydC9vbkNvbXBsZXRlIGluIHRoZSBzdGFnZ2VyIG9iamVjdC4gVGhlc2Ugc2hvdWxkIGZpcmUgd2l0aCBlYWNoIGluZGl2aWR1YWwgdHdlZW4uXG4gICAgICAgICAgZm9yIChwIGluIHN0YWdnZXIpIHtcbiAgICAgICAgICAgIGlmICh+X3N0YWdnZXJUd2VlblByb3BzLmluZGV4T2YocCkpIHtcbiAgICAgICAgICAgICAgc3RhZ2dlclZhcnNUb01lcmdlIHx8IChzdGFnZ2VyVmFyc1RvTWVyZ2UgPSB7fSk7XG4gICAgICAgICAgICAgIHN0YWdnZXJWYXJzVG9NZXJnZVtwXSA9IHN0YWdnZXJbcF07XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9XG5cbiAgICAgICAgZm9yIChpID0gMDsgaSA8IGw7IGkrKykge1xuICAgICAgICAgIGNvcHkgPSBfY29weUV4Y2x1ZGluZyh2YXJzLCBfc3RhZ2dlclByb3BzVG9Ta2lwKTtcbiAgICAgICAgICBjb3B5LnN0YWdnZXIgPSAwO1xuICAgICAgICAgIGVhc2VSZXZlcnNlICYmIChjb3B5LmVhc2VSZXZlcnNlID0gZWFzZVJldmVyc2UpO1xuICAgICAgICAgIHN0YWdnZXJWYXJzVG9NZXJnZSAmJiBfbWVyZ2UoY29weSwgc3RhZ2dlclZhcnNUb01lcmdlKTtcbiAgICAgICAgICBjdXJUYXJnZXQgPSBwYXJzZWRUYXJnZXRzW2ldOyAvL2Rvbid0IGp1c3QgY29weSBkdXJhdGlvbiBvciBkZWxheSBiZWNhdXNlIGlmIHRoZXkncmUgYSBzdHJpbmcgb3IgZnVuY3Rpb24sIHdlJ2QgZW5kIHVwIGluIGFuIGluZmluaXRlIGxvb3AgYmVjYXVzZSBfaXNGdW5jT3JTdHJpbmcoKSB3b3VsZCBldmFsdWF0ZSBhcyB0cnVlIGluIHRoZSBjaGlsZCB0d2VlbnMsIGVudGVyaW5nIHRoaXMgbG9vcCwgZXRjLiBTbyB3ZSBwYXJzZSB0aGUgdmFsdWUgc3RyYWlnaHQgZnJvbSB2YXJzIGFuZCBkZWZhdWx0IHRvIDAuXG5cbiAgICAgICAgICBjb3B5LmR1cmF0aW9uID0gK19wYXJzZUZ1bmNPclN0cmluZyhkdXJhdGlvbiwgX2Fzc2VydFRoaXNJbml0aWFsaXplZChfdGhpczMpLCBpLCBjdXJUYXJnZXQsIHBhcnNlZFRhcmdldHMpO1xuICAgICAgICAgIGNvcHkuZGVsYXkgPSAoK19wYXJzZUZ1bmNPclN0cmluZyhkZWxheSwgX2Fzc2VydFRoaXNJbml0aWFsaXplZChfdGhpczMpLCBpLCBjdXJUYXJnZXQsIHBhcnNlZFRhcmdldHMpIHx8IDApIC0gX3RoaXMzLl9kZWxheTtcblxuICAgICAgICAgIGlmICghc3RhZ2dlciAmJiBsID09PSAxICYmIGNvcHkuZGVsYXkpIHtcbiAgICAgICAgICAgIC8vIGlmIHNvbWVvbmUgZG9lcyBkZWxheTpcInJhbmRvbSgxLCA1KVwiLCByZXBlYXQ6LTEsIGZvciBleGFtcGxlLCB0aGUgZGVsYXkgc2hvdWxkbid0IGJlIGluc2lkZSB0aGUgcmVwZWF0LlxuICAgICAgICAgICAgX3RoaXMzLl9kZWxheSA9IGRlbGF5ID0gY29weS5kZWxheTtcbiAgICAgICAgICAgIF90aGlzMy5fc3RhcnQgKz0gZGVsYXk7XG4gICAgICAgICAgICBjb3B5LmRlbGF5ID0gMDtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICB0bC50byhjdXJUYXJnZXQsIGNvcHksIHN0YWdnZXJGdW5jID8gc3RhZ2dlckZ1bmMoaSwgY3VyVGFyZ2V0LCBwYXJzZWRUYXJnZXRzKSA6IDApO1xuICAgICAgICAgIHRsLl9lYXNlID0gX2Vhc2VNYXAubm9uZTtcbiAgICAgICAgfVxuXG4gICAgICAgIHRsLmR1cmF0aW9uKCkgPyBkdXJhdGlvbiA9IGRlbGF5ID0gMCA6IF90aGlzMy50aW1lbGluZSA9IDA7IC8vIGlmIHRoZSB0aW1lbGluZSdzIGR1cmF0aW9uIGlzIDAsIHdlIGRvbid0IG5lZWQgYSB0aW1lbGluZSBpbnRlcm5hbGx5IVxuICAgICAgfSBlbHNlIGlmIChrZXlmcmFtZXMpIHtcbiAgICAgICAgX2luaGVyaXREZWZhdWx0cyhfc2V0RGVmYXVsdHModGwudmFycy5kZWZhdWx0cywge1xuICAgICAgICAgIGVhc2U6IFwibm9uZVwiXG4gICAgICAgIH0pKTtcblxuICAgICAgICB0bC5fZWFzZSA9IF9wYXJzZUVhc2Uoa2V5ZnJhbWVzLmVhc2UgfHwgdmFycy5lYXNlIHx8IFwibm9uZVwiKTtcbiAgICAgICAgdmFyIHRpbWUgPSAwLFxuICAgICAgICAgICAgYSxcbiAgICAgICAgICAgIGtmLFxuICAgICAgICAgICAgdjtcblxuICAgICAgICBpZiAoX2lzQXJyYXkoa2V5ZnJhbWVzKSkge1xuICAgICAgICAgIGtleWZyYW1lcy5mb3JFYWNoKGZ1bmN0aW9uIChmcmFtZSkge1xuICAgICAgICAgICAgcmV0dXJuIHRsLnRvKHBhcnNlZFRhcmdldHMsIGZyYW1lLCBcIj5cIik7XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgdGwuZHVyYXRpb24oKTsgLy8gdG8gZW5zdXJlIHRsLl9kdXIgaXMgY2FjaGVkIGJlY2F1c2Ugd2UgdGFwIGludG8gaXQgZm9yIHBlcmZvcm1hbmNlIHB1cnBvc2VzIGluIHRoZSByZW5kZXIoKSBtZXRob2QuXG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY29weSA9IHt9O1xuXG4gICAgICAgICAgZm9yIChwIGluIGtleWZyYW1lcykge1xuICAgICAgICAgICAgcCA9PT0gXCJlYXNlXCIgfHwgcCA9PT0gXCJlYXNlRWFjaFwiIHx8IF9wYXJzZUtleWZyYW1lKHAsIGtleWZyYW1lc1twXSwgY29weSwga2V5ZnJhbWVzLmVhc2VFYWNoKTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBmb3IgKHAgaW4gY29weSkge1xuICAgICAgICAgICAgYSA9IGNvcHlbcF0uc29ydChmdW5jdGlvbiAoYSwgYikge1xuICAgICAgICAgICAgICByZXR1cm4gYS50IC0gYi50O1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB0aW1lID0gMDtcblxuICAgICAgICAgICAgZm9yIChpID0gMDsgaSA8IGEubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICAgICAga2YgPSBhW2ldO1xuICAgICAgICAgICAgICB2ID0ge1xuICAgICAgICAgICAgICAgIGVhc2U6IGtmLmUsXG4gICAgICAgICAgICAgICAgZHVyYXRpb246IChrZi50IC0gKGkgPyBhW2kgLSAxXS50IDogMCkpIC8gMTAwICogZHVyYXRpb25cbiAgICAgICAgICAgICAgfTtcbiAgICAgICAgICAgICAgdltwXSA9IGtmLnY7XG4gICAgICAgICAgICAgIHRsLnRvKHBhcnNlZFRhcmdldHMsIHYsIHRpbWUpO1xuICAgICAgICAgICAgICB0aW1lICs9IHYuZHVyYXRpb247XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgdGwuZHVyYXRpb24oKSA8IGR1cmF0aW9uICYmIHRsLnRvKHt9LCB7XG4gICAgICAgICAgICBkdXJhdGlvbjogZHVyYXRpb24gLSB0bC5kdXJhdGlvbigpXG4gICAgICAgICAgfSk7IC8vIGluIGNhc2Uga2V5ZnJhbWVzIGRpZG4ndCBnbyB0byAxMDAlXG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgZHVyYXRpb24gfHwgX3RoaXMzLmR1cmF0aW9uKGR1cmF0aW9uID0gdGwuZHVyYXRpb24oKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIF90aGlzMy50aW1lbGluZSA9IDA7IC8vc3BlZWQgb3B0aW1pemF0aW9uLCBmYXN0ZXIgbG9va3VwcyAobm8gZ29pbmcgdXAgdGhlIHByb3RvdHlwZSBjaGFpbilcbiAgICB9XG5cbiAgICBpZiAob3ZlcndyaXRlID09PSB0cnVlICYmICFfc3VwcHJlc3NPdmVyd3JpdGVzKSB7XG4gICAgICBfb3ZlcndyaXRpbmdUd2VlbiA9IF9hc3NlcnRUaGlzSW5pdGlhbGl6ZWQoX3RoaXMzKTtcblxuICAgICAgX2dsb2JhbFRpbWVsaW5lLmtpbGxUd2VlbnNPZihwYXJzZWRUYXJnZXRzKTtcblxuICAgICAgX292ZXJ3cml0aW5nVHdlZW4gPSAwO1xuICAgIH1cblxuICAgIF9hZGRUb1RpbWVsaW5lKHBhcmVudCwgX2Fzc2VydFRoaXNJbml0aWFsaXplZChfdGhpczMpLCBwb3NpdGlvbik7XG5cbiAgICB2YXJzLnJldmVyc2VkICYmIF90aGlzMy5yZXZlcnNlKCk7XG4gICAgdmFycy5wYXVzZWQgJiYgX3RoaXMzLnBhdXNlZCh0cnVlKTtcblxuICAgIGlmIChpbW1lZGlhdGVSZW5kZXIgfHwgIWR1cmF0aW9uICYmICFrZXlmcmFtZXMgJiYgX3RoaXMzLl9zdGFydCA9PT0gX3JvdW5kUHJlY2lzZShwYXJlbnQuX3RpbWUpICYmIF9pc05vdEZhbHNlKGltbWVkaWF0ZVJlbmRlcikgJiYgX2hhc05vUGF1c2VkQW5jZXN0b3JzKF9hc3NlcnRUaGlzSW5pdGlhbGl6ZWQoX3RoaXMzKSkgJiYgcGFyZW50LmRhdGEgIT09IFwibmVzdGVkXCIpIHtcbiAgICAgIF90aGlzMy5fdFRpbWUgPSAtX3RpbnlOdW07IC8vZm9yY2VzIGEgcmVuZGVyIHdpdGhvdXQgaGF2aW5nIHRvIHNldCB0aGUgcmVuZGVyKCkgXCJmb3JjZVwiIHBhcmFtZXRlciB0byB0cnVlIGJlY2F1c2Ugd2Ugd2FudCB0byBhbGxvdyBsYXp5aW5nIGJ5IGRlZmF1bHQgKHVzaW5nIHRoZSBcImZvcmNlXCIgcGFyYW1ldGVyIGFsd2F5cyBmb3JjZXMgYW4gaW1tZWRpYXRlIGZ1bGwgcmVuZGVyKVxuXG4gICAgICBfdGhpczMucmVuZGVyKE1hdGgubWF4KDAsIC1kZWxheSkgfHwgMCk7IC8vaW4gY2FzZSBkZWxheSBpcyBuZWdhdGl2ZVxuXG4gICAgfVxuXG4gICAgc2Nyb2xsVHJpZ2dlciAmJiBfc2Nyb2xsVHJpZ2dlcihfYXNzZXJ0VGhpc0luaXRpYWxpemVkKF90aGlzMyksIHNjcm9sbFRyaWdnZXIpO1xuICAgIHJldHVybiBfdGhpczM7XG4gIH1cblxuICB2YXIgX3Byb3RvMyA9IFR3ZWVuLnByb3RvdHlwZTtcblxuICBfcHJvdG8zLnJlbmRlciA9IGZ1bmN0aW9uIHJlbmRlcih0b3RhbFRpbWUsIHN1cHByZXNzRXZlbnRzLCBmb3JjZSkge1xuICAgIHZhciBwcmV2VGltZSA9IHRoaXMuX3RpbWUsXG4gICAgICAgIHREdXIgPSB0aGlzLl90RHVyLFxuICAgICAgICBkdXIgPSB0aGlzLl9kdXIsXG4gICAgICAgIGlzTmVnYXRpdmUgPSB0b3RhbFRpbWUgPCAwLFxuICAgICAgICB0VGltZSA9IHRvdGFsVGltZSA+IHREdXIgLSBfdGlueU51bSAmJiAhaXNOZWdhdGl2ZSA/IHREdXIgOiB0b3RhbFRpbWUgPCBfdGlueU51bSA/IDAgOiB0b3RhbFRpbWUsXG4gICAgICAgIHRpbWUsXG4gICAgICAgIHB0LFxuICAgICAgICBpdGVyYXRpb24sXG4gICAgICAgIGN5Y2xlRHVyYXRpb24sXG4gICAgICAgIHByZXZJdGVyYXRpb24sXG4gICAgICAgIGlzWW95byxcbiAgICAgICAgcmF0aW8sXG4gICAgICAgIHRpbWVsaW5lO1xuXG4gICAgaWYgKCFkdXIpIHtcbiAgICAgIF9yZW5kZXJaZXJvRHVyYXRpb25Ud2Vlbih0aGlzLCB0b3RhbFRpbWUsIHN1cHByZXNzRXZlbnRzLCBmb3JjZSk7XG4gICAgfSBlbHNlIGlmICh0VGltZSAhPT0gdGhpcy5fdFRpbWUgfHwgIXRvdGFsVGltZSB8fCBmb3JjZSB8fCAhdGhpcy5faW5pdHRlZCAmJiB0aGlzLl90VGltZSB8fCB0aGlzLl9zdGFydEF0ICYmIHRoaXMuX3pUaW1lIDwgMCAhPT0gaXNOZWdhdGl2ZSB8fCB0aGlzLl9sYXp5KSB7XG4gICAgICAvLyB0aGlzIHNlbnNlcyBpZiB3ZSdyZSBjcm9zc2luZyBvdmVyIHRoZSBzdGFydCB0aW1lLCBpbiB3aGljaCBjYXNlIHdlIG11c3QgcmVjb3JkIF96VGltZSBhbmQgZm9yY2UgdGhlIHJlbmRlciwgYnV0IHdlIGRvIGl0IGluIHRoaXMgbGVuZ3RoeSBjb25kaXRpb25hbCB3YXkgZm9yIHBlcmZvcm1hbmNlIHJlYXNvbnMgKHVzdWFsbHkgd2UgY2FuIHNraXAgdGhlIGNhbGN1bGF0aW9ucyk6IHRoaXMuX2luaXR0ZWQgJiYgKHRoaXMuX3pUaW1lIDwgMCkgIT09ICh0b3RhbFRpbWUgPCAwKVxuICAgICAgdGltZSA9IHRUaW1lO1xuICAgICAgdGltZWxpbmUgPSB0aGlzLnRpbWVsaW5lO1xuXG4gICAgICBpZiAodGhpcy5fcmVwZWF0KSB7XG4gICAgICAgIC8vYWRqdXN0IHRoZSB0aW1lIGZvciByZXBlYXRzIGFuZCB5b3lvc1xuICAgICAgICBjeWNsZUR1cmF0aW9uID0gZHVyICsgdGhpcy5fckRlbGF5O1xuXG4gICAgICAgIGlmICh0aGlzLl9yZXBlYXQgPCAtMSAmJiBpc05lZ2F0aXZlKSB7XG4gICAgICAgICAgcmV0dXJuIHRoaXMudG90YWxUaW1lKGN5Y2xlRHVyYXRpb24gKiAxMDAgKyB0b3RhbFRpbWUsIHN1cHByZXNzRXZlbnRzLCBmb3JjZSk7XG4gICAgICAgIH1cblxuICAgICAgICB0aW1lID0gX3JvdW5kUHJlY2lzZSh0VGltZSAlIGN5Y2xlRHVyYXRpb24pOyAvL3JvdW5kIHRvIGF2b2lkIGZsb2F0aW5nIHBvaW50IGVycm9ycy4gKDQgJSAwLjggc2hvdWxkIGJlIDAgYnV0IHNvbWUgYnJvd3NlcnMgcmVwb3J0IGl0IGFzIDAuNzk5OTk5OTkhKVxuXG4gICAgICAgIGlmICh0VGltZSA9PT0gdER1cikge1xuICAgICAgICAgIC8vIHRoZSB0RHVyID09PSB0VGltZSBpcyBmb3IgZWRnZSBjYXNlcyB3aGVyZSB0aGVyZSdzIGEgbGVuZ3RoeSBkZWNpbWFsIG9uIHRoZSBkdXJhdGlvbiBhbmQgaXQgbWF5IHJlYWNoIHRoZSB2ZXJ5IGVuZCBidXQgdGhlIHRpbWUgaXMgcmVuZGVyZWQgYXMgbm90LXF1aXRlLXRoZXJlIChyZW1lbWJlciwgdER1ciBpcyByb3VuZGVkIHRvIDQgZGVjaW1hbHMgd2hlcmVhcyBkdXIgaXNuJ3QpXG4gICAgICAgICAgaXRlcmF0aW9uID0gdGhpcy5fcmVwZWF0O1xuICAgICAgICAgIHRpbWUgPSBkdXI7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgcHJldkl0ZXJhdGlvbiA9IF9yb3VuZFByZWNpc2UodFRpbWUgLyBjeWNsZUR1cmF0aW9uKTsgLy8gZnVsbCBkZWNpbWFsIHZlcnNpb24gb2YgaXRlcmF0aW9ucywgbm90IHRoZSBwcmV2aW91cyBpdGVyYXRpb24gKHdlJ3JlIHJldXNpbmcgcHJldkl0ZXJhdGlvbiB2YXJpYWJsZSBmb3IgZWZmaWNpZW5jeSlcblxuICAgICAgICAgIGl0ZXJhdGlvbiA9IH5+cHJldkl0ZXJhdGlvbjtcblxuICAgICAgICAgIGlmIChpdGVyYXRpb24gJiYgaXRlcmF0aW9uID09PSBwcmV2SXRlcmF0aW9uKSB7XG4gICAgICAgICAgICB0aW1lID0gZHVyO1xuICAgICAgICAgICAgaXRlcmF0aW9uLS07XG4gICAgICAgICAgfSBlbHNlIGlmICh0aW1lID4gZHVyKSB7XG4gICAgICAgICAgICB0aW1lID0gZHVyO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuXG4gICAgICAgIGlzWW95byA9IHRoaXMuX3lveW8gJiYgaXRlcmF0aW9uICYgMTtcbiAgICAgICAgaWYgKGlzWW95bykgdGltZSA9IGR1ciAtIHRpbWU7XG4gICAgICAgIHByZXZJdGVyYXRpb24gPSBfYW5pbWF0aW9uQ3ljbGUodGhpcy5fdFRpbWUsIGN5Y2xlRHVyYXRpb24pO1xuXG4gICAgICAgIGlmICh0aW1lID09PSBwcmV2VGltZSAmJiAhZm9yY2UgJiYgdGhpcy5faW5pdHRlZCAmJiBpdGVyYXRpb24gPT09IHByZXZJdGVyYXRpb24pIHtcbiAgICAgICAgICAvL2NvdWxkIGJlIGR1cmluZyB0aGUgcmVwZWF0RGVsYXkgcGFydC4gTm8gbmVlZCB0byByZW5kZXIgYW5kIGZpcmUgY2FsbGJhY2tzLlxuICAgICAgICAgIHRoaXMuX3RUaW1lID0gdFRpbWU7XG4gICAgICAgICAgcmV0dXJuIHRoaXM7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoaXRlcmF0aW9uICE9PSBwcmV2SXRlcmF0aW9uKSB7XG4gICAgICAgICAgLy9yZXBlYXRSZWZyZXNoIGZ1bmN0aW9uYWxpdHlcbiAgICAgICAgICBpZiAodGhpcy52YXJzLnJlcGVhdFJlZnJlc2ggJiYgIWlzWW95byAmJiAhdGhpcy5fbG9jayAmJiB0aW1lICE9PSBjeWNsZUR1cmF0aW9uICYmIHRoaXMuX2luaXR0ZWQpIHtcbiAgICAgICAgICAgIC8vIHRoaXMuX3RpbWUgd2lsbCA9PT0gY3ljbGVEdXJhdGlvbiB3aGVuIHdlIHJlbmRlciBhdCBFWEFDVExZIHRoZSBlbmQgb2YgYW4gaXRlcmF0aW9uLiBXaXRob3V0IHRoaXMgY29uZGl0aW9uLCBpdCdkIG9mdGVuIGRvIHRoZSByZXBlYXRSZWZyZXNoIHJlbmRlciBUV0lDRSAoYWdhaW4gb24gdGhlIHZlcnkgbmV4dCB0aWNrKS5cbiAgICAgICAgICAgIHRoaXMuX2xvY2sgPSBmb3JjZSA9IDE7IC8vZm9yY2UsIG90aGVyd2lzZSBpZiBsYXp5IGlzIHRydWUsIHRoZSBfYXR0ZW1wdEluaXRUd2VlbigpIHdpbGwgcmV0dXJuIGFuZCB3ZSdsbCBqdW1wIG91dCBhbmQgZ2V0IGNhdWdodCBib3VuY2luZyBvbiBlYWNoIHRpY2suXG5cbiAgICAgICAgICAgIHRoaXMucmVuZGVyKF9yb3VuZFByZWNpc2UoY3ljbGVEdXJhdGlvbiAqIGl0ZXJhdGlvbiksIHRydWUpLmludmFsaWRhdGUoKS5fbG9jayA9IDA7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmICghdGhpcy5faW5pdHRlZCkge1xuICAgICAgICBpZiAoX2F0dGVtcHRJbml0VHdlZW4odGhpcywgaXNOZWdhdGl2ZSA/IHRvdGFsVGltZSA6IHRpbWUsIGZvcmNlLCBzdXBwcmVzc0V2ZW50cywgdFRpbWUpKSB7XG4gICAgICAgICAgdGhpcy5fdFRpbWUgPSAwOyAvLyBpbiBjb25zdHJ1Y3RvciBpZiBpbW1lZGlhdGVSZW5kZXIgaXMgdHJ1ZSwgd2Ugc2V0IF90VGltZSB0byAtX3RpbnlOdW0gdG8gaGF2ZSB0aGUgcGxheWhlYWQgY3Jvc3MgdGhlIHN0YXJ0aW5nIHBvaW50IGJ1dCB3ZSBjYW4ndCBsZWF2ZSBfdFRpbWUgYXMgYSBuZWdhdGl2ZSBudW1iZXIuXG5cbiAgICAgICAgICByZXR1cm4gdGhpcztcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChwcmV2VGltZSAhPT0gdGhpcy5fdGltZSAmJiAhKGZvcmNlICYmIHRoaXMudmFycy5yZXBlYXRSZWZyZXNoICYmIGl0ZXJhdGlvbiAhPT0gcHJldkl0ZXJhdGlvbikpIHtcbiAgICAgICAgICAvLyByYXJlIGVkZ2UgY2FzZSAtIGR1cmluZyBpbml0aWFsaXphdGlvbiwgYW4gb25VcGRhdGUgaW4gdGhlIF9zdGFydEF0ICguZnJvbVRvKCkpIG1pZ2h0IGZvcmNlIHRoaXMgdHdlZW4gdG8gcmVuZGVyIGF0IGEgZGlmZmVyZW50IHNwb3QgaW4gd2hpY2ggY2FzZSB3ZSBzaG91bGQgZGl0Y2ggdGhpcyByZW5kZXIoKSBjYWxsIHNvIHRoYXQgaXQgZG9lc24ndCByZXZlcnQgdGhlIHZhbHVlcy4gQnV0IHdlIGFsc28gZG9uJ3Qgd2FudCB0byBkdW1wIGlmIHdlJ3JlIGRvaW5nIGEgcmVwZWF0UmVmcmVzaCByZW5kZXIhXG4gICAgICAgICAgcmV0dXJuIHRoaXM7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoZHVyICE9PSB0aGlzLl9kdXIpIHtcbiAgICAgICAgICAvLyB3aGlsZSBpbml0dGluZywgYSBwbHVnaW4gbGlrZSBJbmVydGlhUGx1Z2luIG1pZ2h0IGFsdGVyIHRoZSBkdXJhdGlvbiwgc28gcmVydW4gZnJvbSB0aGUgc3RhcnQgdG8gZW5zdXJlIGV2ZXJ5dGhpbmcgcmVuZGVycyBhcyBpdCBzaG91bGQuXG4gICAgICAgICAgcmV0dXJuIHRoaXMucmVuZGVyKHRvdGFsVGltZSwgc3VwcHJlc3NFdmVudHMsIGZvcmNlKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5fckVhc2UpIHtcbiAgICAgICAgdmFyIGludiA9IHRpbWUgPCBwcmV2VGltZTtcblxuICAgICAgICBpZiAoaW52ICE9PSB0aGlzLl9pbnYpIHtcbiAgICAgICAgICB2YXIgc2VnRHVyID0gaW52ID8gcHJldlRpbWUgOiBkdXIgLSBwcmV2VGltZTtcbiAgICAgICAgICB0aGlzLl9pbnYgPSBpbnY7XG4gICAgICAgICAgaWYgKHRoaXMuX2Zyb20pIHRoaXMucmF0aW8gPSAxIC0gdGhpcy5yYXRpbztcbiAgICAgICAgICB0aGlzLl9pbnZSYXRpbyA9IHRoaXMucmF0aW87XG4gICAgICAgICAgdGhpcy5faW52VGltZSA9IHByZXZUaW1lO1xuICAgICAgICAgIHRoaXMuX2ludlJlY2lwID0gc2VnRHVyID8gKGludiA/IC0xIDogMSkgLyBzZWdEdXIgOiAwO1xuICAgICAgICAgIHRoaXMuX2ludlNjYWxlID0gaW52ID8gLXRoaXMucmF0aW8gOiAxIC0gdGhpcy5yYXRpbztcbiAgICAgICAgICB0aGlzLl9pbnZFYXNlID0gaW52ID8gdGhpcy5fckVhc2UgOiB0aGlzLl9lYXNlO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5yYXRpbyA9IHJhdGlvID0gdGhpcy5faW52UmF0aW8gKyB0aGlzLl9pbnZTY2FsZSAqIHRoaXMuX2ludkVhc2UoKHRpbWUgLSB0aGlzLl9pbnZUaW1lKSAqIHRoaXMuX2ludlJlY2lwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMucmF0aW8gPSByYXRpbyA9IHRoaXMuX2Vhc2UodGltZSAvIGR1cik7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLl9mcm9tKSB0aGlzLnJhdGlvID0gcmF0aW8gPSAxIC0gcmF0aW87XG4gICAgICB0aGlzLl90VGltZSA9IHRUaW1lO1xuICAgICAgdGhpcy5fdGltZSA9IHRpbWU7XG5cbiAgICAgIGlmICghdGhpcy5fYWN0ICYmIHRoaXMuX3RzKSB7XG4gICAgICAgIHRoaXMuX2FjdCA9IDE7IC8vYXMgbG9uZyBhcyBpdCdzIG5vdCBwYXVzZWQsIGZvcmNlIGl0IHRvIGJlIGFjdGl2ZSBzbyB0aGF0IGlmIHRoZSB1c2VyIHJlbmRlcnMgaW5kZXBlbmRlbnQgb2YgdGhlIHBhcmVudCB0aW1lbGluZSwgaXQnbGwgYmUgZm9yY2VkIHRvIHJlLXJlbmRlciBvbiB0aGUgbmV4dCB0aWNrLlxuXG4gICAgICAgIHRoaXMuX2xhenkgPSAwO1xuICAgICAgfVxuXG4gICAgICBpZiAoIXByZXZUaW1lICYmIHRUaW1lICYmICFzdXBwcmVzc0V2ZW50cyAmJiAhcHJldkl0ZXJhdGlvbikge1xuICAgICAgICBfY2FsbGJhY2sodGhpcywgXCJvblN0YXJ0XCIpO1xuXG4gICAgICAgIGlmICh0aGlzLl90VGltZSAhPT0gdFRpbWUpIHtcbiAgICAgICAgICAvLyBpbiBjYXNlIHRoZSBvblN0YXJ0IHRyaWdnZXJlZCBhIHJlbmRlciBhdCBhIGRpZmZlcmVudCBzcG90LCBlamVjdC4gTGlrZSBpZiBzb21lb25lIGRpZCBhbmltYXRpb24ucGF1c2UoMC41KSBvciBzb21ldGhpbmcgaW5zaWRlIHRoZSBvblN0YXJ0LlxuICAgICAgICAgIHJldHVybiB0aGlzO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHB0ID0gdGhpcy5fcHQ7XG5cbiAgICAgIHdoaWxlIChwdCkge1xuICAgICAgICBwdC5yKHJhdGlvLCBwdC5kKTtcbiAgICAgICAgcHQgPSBwdC5fbmV4dDtcbiAgICAgIH1cblxuICAgICAgdGltZWxpbmUgJiYgdGltZWxpbmUucmVuZGVyKHRvdGFsVGltZSA8IDAgPyB0b3RhbFRpbWUgOiB0aW1lbGluZS5fZHVyICogdGltZWxpbmUuX2Vhc2UodGltZSAvIHRoaXMuX2R1ciksIHN1cHByZXNzRXZlbnRzLCBmb3JjZSkgfHwgdGhpcy5fc3RhcnRBdCAmJiAodGhpcy5felRpbWUgPSB0b3RhbFRpbWUpO1xuXG4gICAgICBpZiAodGhpcy5fb25VcGRhdGUgJiYgIXN1cHByZXNzRXZlbnRzKSB7XG4gICAgICAgIGlzTmVnYXRpdmUgJiYgX3Jld2luZFN0YXJ0QXQodGhpcywgdG90YWxUaW1lLCBzdXBwcmVzc0V2ZW50cywgZm9yY2UpOyAvL25vdGU6IGZvciBwZXJmb3JtYW5jZSByZWFzb25zLCB3ZSB0dWNrIHRoaXMgY29uZGl0aW9uYWwgbG9naWMgaW5zaWRlIGxlc3MgdHJhdmVsZWQgYXJlYXMgKG1vc3QgdHdlZW5zIGRvbid0IGhhdmUgYW4gb25VcGRhdGUpLiBXZSdkIGp1c3QgaGF2ZSBpdCBhdCB0aGUgZW5kIGJlZm9yZSB0aGUgb25Db21wbGV0ZSwgYnV0IHRoZSB2YWx1ZXMgc2hvdWxkIGJlIHVwZGF0ZWQgYmVmb3JlIGFueSBvblVwZGF0ZSBpcyBjYWxsZWQsIHNvIHdlIEFMU08gcHV0IGl0IGhlcmUgYW5kIHRoZW4gaWYgaXQncyBub3QgY2FsbGVkLCB3ZSBkbyBzbyBsYXRlciBuZWFyIHRoZSBvbkNvbXBsZXRlLlxuXG4gICAgICAgIF9jYWxsYmFjayh0aGlzLCBcIm9uVXBkYXRlXCIpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLl9yZXBlYXQgJiYgaXRlcmF0aW9uICE9PSBwcmV2SXRlcmF0aW9uICYmIHRoaXMudmFycy5vblJlcGVhdCAmJiAhc3VwcHJlc3NFdmVudHMgJiYgdGhpcy5wYXJlbnQgJiYgX2NhbGxiYWNrKHRoaXMsIFwib25SZXBlYXRcIik7XG5cbiAgICAgIGlmICgodFRpbWUgPT09IHRoaXMuX3REdXIgfHwgIXRUaW1lKSAmJiB0aGlzLl90VGltZSA9PT0gdFRpbWUpIHtcbiAgICAgICAgaXNOZWdhdGl2ZSAmJiAhdGhpcy5fb25VcGRhdGUgJiYgX3Jld2luZFN0YXJ0QXQodGhpcywgdG90YWxUaW1lLCB0cnVlLCB0cnVlKTtcbiAgICAgICAgKHRvdGFsVGltZSB8fCAhZHVyKSAmJiAodFRpbWUgPT09IHRoaXMuX3REdXIgJiYgdGhpcy5fdHMgPiAwIHx8ICF0VGltZSAmJiB0aGlzLl90cyA8IDApICYmIF9yZW1vdmVGcm9tUGFyZW50KHRoaXMsIDEpOyAvLyBkb24ndCByZW1vdmUgaWYgd2UncmUgcmVuZGVyaW5nIGF0IGV4YWN0bHkgYSB0aW1lIG9mIDAsIGFzIHRoZXJlIGNvdWxkIGJlIGF1dG9SZXZlcnQgdmFsdWVzIHRoYXQgc2hvdWxkIGdldCBzZXQgb24gdGhlIG5leHQgdGljayAoaWYgdGhlIHBsYXloZWFkIGdvZXMgYmFja3dhcmQgYmV5b25kIHRoZSBzdGFydFRpbWUsIG5lZ2F0aXZlIHRvdGFsVGltZSkuIERvbid0IHJlbW92ZSBpZiB0aGUgdGltZWxpbmUgaXMgcmV2ZXJzZWQgYW5kIHRoZSBwbGF5aGVhZCBpc24ndCBhdCAwLCBvdGhlcndpc2UgdGwucHJvZ3Jlc3MoMSkucmV2ZXJzZSgpIHdvbid0IHdvcmsuIE9ubHkgcmVtb3ZlIGlmIHRoZSBwbGF5aGVhZCBpcyBhdCB0aGUgZW5kIGFuZCB0aW1lU2NhbGUgaXMgcG9zaXRpdmUsIG9yIGlmIHRoZSBwbGF5aGVhZCBpcyBhdCAwIGFuZCB0aGUgdGltZVNjYWxlIGlzIG5lZ2F0aXZlLlxuXG4gICAgICAgIGlmICghc3VwcHJlc3NFdmVudHMgJiYgIShpc05lZ2F0aXZlICYmICFwcmV2VGltZSkgJiYgKHRUaW1lIHx8IHByZXZUaW1lIHx8IGlzWW95bykpIHtcbiAgICAgICAgICAvLyBpZiBwcmV2VGltZSBhbmQgdFRpbWUgYXJlIHplcm8sIHdlIHNob3VsZG4ndCBmaXJlIHRoZSBvblJldmVyc2VDb21wbGV0ZS4gVGhpcyBjb3VsZCBoYXBwZW4gaWYgeW91IGdzYXAudG8oLi4uIHtwYXVzZWQ6dHJ1ZX0pLnBsYXkoKTtcbiAgICAgICAgICBfY2FsbGJhY2sodGhpcywgdFRpbWUgPT09IHREdXIgPyBcIm9uQ29tcGxldGVcIiA6IFwib25SZXZlcnNlQ29tcGxldGVcIiwgdHJ1ZSk7XG5cbiAgICAgICAgICB0aGlzLl9wcm9tICYmICEodFRpbWUgPCB0RHVyICYmIHRoaXMudGltZVNjYWxlKCkgPiAwKSAmJiB0aGlzLl9wcm9tKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICByZXR1cm4gdGhpcztcbiAgfTtcblxuICBfcHJvdG8zLnRhcmdldHMgPSBmdW5jdGlvbiB0YXJnZXRzKCkge1xuICAgIHJldHVybiB0aGlzLl90YXJnZXRzO1xuICB9O1xuXG4gIF9wcm90bzMuaW52YWxpZGF0ZSA9IGZ1bmN0aW9uIGludmFsaWRhdGUoc29mdCkge1xuICAgIC8vIFwic29mdFwiIGdpdmVzIHVzIGEgd2F5IHRvIGNsZWFyIG91dCBldmVyeXRoaW5nIEVYQ0VQVCB0aGUgcmVjb3JkZWQgcHJlLVwiZnJvbVwiIHBvcnRpb24gb2YgZnJvbSgpIHR3ZWVucy4gT3RoZXJ3aXNlLCBmb3IgZXhhbXBsZSwgaWYgeW91IHR3ZWVuLnByb2dyZXNzKDEpLnJlbmRlcigwLCB0cnVlIHRydWUpLmludmFsaWRhdGUoKSwgdGhlIFwiZnJvbVwiIHZhbHVlcyB3b3VsZCBwZXJzaXN0IGFuZCB0aGVuIG9uIHRoZSBuZXh0IHJlbmRlciwgdGhlIGZyb20oKSB0d2VlbnMgd291bGQgaW5pdGlhbGl6ZSBhbmQgdGhlIGN1cnJlbnQgdmFsdWUgd291bGQgbWF0Y2ggdGhlIFwiZnJvbVwiIHZhbHVlcywgdGh1cyBhbmltYXRlIGZyb20gdGhlIHNhbWUgdmFsdWUgdG8gdGhlIHNhbWUgdmFsdWUgKG5vIGFuaW1hdGlvbikuIFdlIHRhcCBpbnRvIHRoaXMgaW4gU2Nyb2xsVHJpZ2dlcidzIHJlZnJlc2goKSB3aGVyZSB3ZSBtdXN0IHB1c2ggYSB0d2VlbiB0byBjb21wbGV0aW9uIGFuZCB0aGVuIGJhY2sgYWdhaW4gYnV0IGhvbm9yIGl0cyBpbml0IHN0YXRlIGluIGNhc2UgdGhlIHR3ZWVuIGlzIGRlcGVuZGVudCBvbiBhbm90aGVyIHR3ZWVuIGZ1cnRoZXIgdXAgb24gdGhlIHBhZ2UuXG4gICAgKCFzb2Z0IHx8ICF0aGlzLnZhcnMucnVuQmFja3dhcmRzKSAmJiAodGhpcy5fc3RhcnRBdCA9IDApO1xuICAgIHRoaXMuX3B0ID0gdGhpcy5fb3AgPSB0aGlzLl9vblVwZGF0ZSA9IHRoaXMuX2xhenkgPSB0aGlzLnJhdGlvID0gMDtcbiAgICB0aGlzLl9wdExvb2t1cCA9IFtdO1xuICAgIHRoaXMudGltZWxpbmUgJiYgdGhpcy50aW1lbGluZS5pbnZhbGlkYXRlKHNvZnQpO1xuICAgIHJldHVybiBfQW5pbWF0aW9uMi5wcm90b3R5cGUuaW52YWxpZGF0ZS5jYWxsKHRoaXMsIHNvZnQpO1xuICB9O1xuXG4gIF9wcm90bzMucmVzZXRUbyA9IGZ1bmN0aW9uIHJlc2V0VG8ocHJvcGVydHksIHZhbHVlLCBzdGFydCwgc3RhcnRJc1JlbGF0aXZlLCBza2lwUmVjdXJzaW9uKSB7XG4gICAgX3RpY2tlckFjdGl2ZSB8fCBfdGlja2VyLndha2UoKTtcbiAgICB0aGlzLl90cyB8fCB0aGlzLnBsYXkoKTtcbiAgICB2YXIgdGltZSA9IE1hdGgubWluKHRoaXMuX2R1ciwgKHRoaXMuX2RwLl90aW1lIC0gdGhpcy5fc3RhcnQpICogdGhpcy5fdHMpLFxuICAgICAgICByYXRpbztcbiAgICB0aGlzLl9pbml0dGVkIHx8IF9pbml0VHdlZW4odGhpcywgdGltZSk7XG4gICAgcmF0aW8gPSB0aGlzLl9lYXNlKHRpbWUgLyB0aGlzLl9kdXIpOyAvLyBkb24ndCBqdXN0IGdldCB0d2Vlbi5yYXRpbyBiZWNhdXNlIGl0IG1heSBub3QgaGF2ZSByZW5kZXJlZCB5ZXQuXG4gICAgLy8gcG9zc2libGUgZnV0dXJlIGFkZGl0aW9uIHRvIGFsbG93IGFuIG9iamVjdCB3aXRoIG11bHRpcGxlIHZhbHVlcyB0byB1cGRhdGUsIGxpa2UgdHdlZW4ucmVzZXRUbyh7eDogMTAwLCB5OiAyMDB9KTsgQXQgdGhpcyBwb2ludCwgaXQgZG9lc24ndCBzZWVtIHdvcnRoIHRoZSBhZGRlZCBrYiBnaXZlbiB0aGUgZmFjdCB0aGF0IG1vc3QgdXNlcnMgd2lsbCBsaWtlbHkgb3B0IGZvciB0aGUgY29udmVuaWVudCBnc2FwLnF1aWNrVG8oKSB3YXkgb2YgaW50ZXJhY3Rpbmcgd2l0aCB0aGlzIG1ldGhvZC5cbiAgICAvLyBpZiAoX2lzT2JqZWN0KHByb3BlcnR5KSkgeyAvLyBwZXJmb3JtYW5jZSBvcHRpbWl6YXRpb25cbiAgICAvLyBcdGZvciAocCBpbiBwcm9wZXJ0eSkge1xuICAgIC8vIFx0XHRpZiAoX3VwZGF0ZVByb3BUd2VlbnModGhpcywgcCwgcHJvcGVydHlbcF0sIHZhbHVlID8gdmFsdWVbcF0gOiBudWxsLCBzdGFydCwgcmF0aW8sIHRpbWUpKSB7XG4gICAgLy8gXHRcdFx0cmV0dXJuIHRoaXMucmVzZXRUbyhwcm9wZXJ0eSwgdmFsdWUsIHN0YXJ0LCBzdGFydElzUmVsYXRpdmUpOyAvLyBpZiBhIFByb3BUd2VlbiB3YXNuJ3QgZm91bmQgZm9yIHRoZSBwcm9wZXJ0eSwgaXQnbGwgZ2V0IGZvcmNlZCB3aXRoIGEgcmUtaW5pdGlhbGl6YXRpb24gc28gd2UgbmVlZCB0byBqdW1wIG91dCBhbmQgc3RhcnQgb3ZlciBhZ2Fpbi5cbiAgICAvLyBcdFx0fVxuICAgIC8vIFx0fVxuICAgIC8vIH0gZWxzZSB7XG5cbiAgICBpZiAoX3VwZGF0ZVByb3BUd2VlbnModGhpcywgcHJvcGVydHksIHZhbHVlLCBzdGFydCwgc3RhcnRJc1JlbGF0aXZlLCByYXRpbywgdGltZSwgc2tpcFJlY3Vyc2lvbikpIHtcbiAgICAgIHJldHVybiB0aGlzLnJlc2V0VG8ocHJvcGVydHksIHZhbHVlLCBzdGFydCwgc3RhcnRJc1JlbGF0aXZlLCAxKTsgLy8gaWYgYSBQcm9wVHdlZW4gd2Fzbid0IGZvdW5kIGZvciB0aGUgcHJvcGVydHksIGl0J2xsIGdldCBmb3JjZWQgd2l0aCBhIHJlLWluaXRpYWxpemF0aW9uIHNvIHdlIG5lZWQgdG8ganVtcCBvdXQgYW5kIHN0YXJ0IG92ZXIgYWdhaW4uXG4gICAgfSAvL31cblxuXG4gICAgX2FsaWduUGxheWhlYWQodGhpcywgMCk7XG5cbiAgICB0aGlzLnBhcmVudCB8fCBfYWRkTGlua2VkTGlzdEl0ZW0odGhpcy5fZHAsIHRoaXMsIFwiX2ZpcnN0XCIsIFwiX2xhc3RcIiwgdGhpcy5fZHAuX3NvcnQgPyBcIl9zdGFydFwiIDogMCk7XG4gICAgcmV0dXJuIHRoaXMucmVuZGVyKDApO1xuICB9O1xuXG4gIF9wcm90bzMua2lsbCA9IGZ1bmN0aW9uIGtpbGwodGFyZ2V0cywgdmFycykge1xuICAgIGlmICh2YXJzID09PSB2b2lkIDApIHtcbiAgICAgIHZhcnMgPSBcImFsbFwiO1xuICAgIH1cblxuICAgIGlmICghdGFyZ2V0cyAmJiAoIXZhcnMgfHwgdmFycyA9PT0gXCJhbGxcIikpIHtcbiAgICAgIHRoaXMuX2xhenkgPSB0aGlzLl9wdCA9IDA7XG4gICAgICB0aGlzLnBhcmVudCA/IF9pbnRlcnJ1cHQodGhpcykgOiB0aGlzLnNjcm9sbFRyaWdnZXIgJiYgdGhpcy5zY3JvbGxUcmlnZ2VyLmtpbGwoISFfcmV2ZXJ0aW5nKTtcbiAgICAgIHJldHVybiB0aGlzO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnRpbWVsaW5lKSB7XG4gICAgICB2YXIgdER1ciA9IHRoaXMudGltZWxpbmUudG90YWxEdXJhdGlvbigpO1xuICAgICAgdGhpcy50aW1lbGluZS5raWxsVHdlZW5zT2YodGFyZ2V0cywgdmFycywgX292ZXJ3cml0aW5nVHdlZW4gJiYgX292ZXJ3cml0aW5nVHdlZW4udmFycy5vdmVyd3JpdGUgIT09IHRydWUpLl9maXJzdCB8fCBfaW50ZXJydXB0KHRoaXMpOyAvLyBpZiBub3RoaW5nIGlzIGxlZnQgdHdlZW5pbmcsIGludGVycnVwdC5cblxuICAgICAgdGhpcy5wYXJlbnQgJiYgdER1ciAhPT0gdGhpcy50aW1lbGluZS50b3RhbER1cmF0aW9uKCkgJiYgX3NldER1cmF0aW9uKHRoaXMsIHRoaXMuX2R1ciAqIHRoaXMudGltZWxpbmUuX3REdXIgLyB0RHVyLCAwLCAxKTsgLy8gaWYgYSBuZXN0ZWQgdHdlZW4gaXMga2lsbGVkIHRoYXQgY2hhbmdlcyB0aGUgZHVyYXRpb24sIGl0IHNob3VsZCBhZmZlY3QgdGhpcyB0d2VlbidzIGR1cmF0aW9uLiBXZSBtdXN0IHVzZSB0aGUgcmF0aW8sIHRob3VnaCwgYmVjYXVzZSBzb21ldGltZXMgdGhlIGludGVybmFsIHRpbWVsaW5lIGlzIHN0cmV0Y2hlZCBsaWtlIGZvciBrZXlmcmFtZXMgd2hlcmUgdGhleSBkb24ndCBhbGwgYWRkIHVwIHRvIHdoYXRldmVyIHRoZSBwYXJlbnQgdHdlZW4ncyBkdXJhdGlvbiB3YXMgc2V0IHRvLlxuXG4gICAgICByZXR1cm4gdGhpcztcbiAgICB9XG5cbiAgICB2YXIgcGFyc2VkVGFyZ2V0cyA9IHRoaXMuX3RhcmdldHMsXG4gICAgICAgIGtpbGxpbmdUYXJnZXRzID0gdGFyZ2V0cyA/IHRvQXJyYXkodGFyZ2V0cykgOiBwYXJzZWRUYXJnZXRzLFxuICAgICAgICBwcm9wVHdlZW5Mb29rdXAgPSB0aGlzLl9wdExvb2t1cCxcbiAgICAgICAgZmlyc3RQVCA9IHRoaXMuX3B0LFxuICAgICAgICBvdmVyd3JpdHRlblByb3BzLFxuICAgICAgICBjdXJMb29rdXAsXG4gICAgICAgIGN1ck92ZXJ3cml0ZVByb3BzLFxuICAgICAgICBwcm9wcyxcbiAgICAgICAgcCxcbiAgICAgICAgcHQsXG4gICAgICAgIGk7XG5cbiAgICBpZiAoKCF2YXJzIHx8IHZhcnMgPT09IFwiYWxsXCIpICYmIF9hcnJheXNNYXRjaChwYXJzZWRUYXJnZXRzLCBraWxsaW5nVGFyZ2V0cykpIHtcbiAgICAgIHZhcnMgPT09IFwiYWxsXCIgJiYgKHRoaXMuX3B0ID0gMCk7XG4gICAgICByZXR1cm4gX2ludGVycnVwdCh0aGlzKTtcbiAgICB9XG5cbiAgICBvdmVyd3JpdHRlblByb3BzID0gdGhpcy5fb3AgPSB0aGlzLl9vcCB8fCBbXTtcblxuICAgIGlmICh2YXJzICE9PSBcImFsbFwiKSB7XG4gICAgICAvL3NvIHBlb3BsZSBjYW4gcGFzcyBpbiBhIGNvbW1hLWRlbGltaXRlZCBsaXN0IG9mIHByb3BlcnR5IG5hbWVzXG4gICAgICBpZiAoX2lzU3RyaW5nKHZhcnMpKSB7XG4gICAgICAgIHAgPSB7fTtcblxuICAgICAgICBfZm9yRWFjaE5hbWUodmFycywgZnVuY3Rpb24gKG5hbWUpIHtcbiAgICAgICAgICByZXR1cm4gcFtuYW1lXSA9IDE7XG4gICAgICAgIH0pO1xuXG4gICAgICAgIHZhcnMgPSBwO1xuICAgICAgfVxuXG4gICAgICB2YXJzID0gX2FkZEFsaWFzZXNUb1ZhcnMocGFyc2VkVGFyZ2V0cywgdmFycyk7XG4gICAgfVxuXG4gICAgaSA9IHBhcnNlZFRhcmdldHMubGVuZ3RoO1xuXG4gICAgd2hpbGUgKGktLSkge1xuICAgICAgaWYgKH5raWxsaW5nVGFyZ2V0cy5pbmRleE9mKHBhcnNlZFRhcmdldHNbaV0pKSB7XG4gICAgICAgIGN1ckxvb2t1cCA9IHByb3BUd2Vlbkxvb2t1cFtpXTtcblxuICAgICAgICBpZiAodmFycyA9PT0gXCJhbGxcIikge1xuICAgICAgICAgIG92ZXJ3cml0dGVuUHJvcHNbaV0gPSB2YXJzO1xuICAgICAgICAgIHByb3BzID0gY3VyTG9va3VwO1xuICAgICAgICAgIGN1ck92ZXJ3cml0ZVByb3BzID0ge307XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgY3VyT3ZlcndyaXRlUHJvcHMgPSBvdmVyd3JpdHRlblByb3BzW2ldID0gb3ZlcndyaXR0ZW5Qcm9wc1tpXSB8fCB7fTtcbiAgICAgICAgICBwcm9wcyA9IHZhcnM7XG4gICAgICAgIH1cblxuICAgICAgICBmb3IgKHAgaW4gcHJvcHMpIHtcbiAgICAgICAgICBwdCA9IGN1ckxvb2t1cCAmJiBjdXJMb29rdXBbcF07XG5cbiAgICAgICAgICBpZiAocHQpIHtcbiAgICAgICAgICAgIGlmICghKFwia2lsbFwiIGluIHB0LmQpIHx8IHB0LmQua2lsbChwKSA9PT0gdHJ1ZSkge1xuICAgICAgICAgICAgICBfcmVtb3ZlTGlua2VkTGlzdEl0ZW0odGhpcywgcHQsIFwiX3B0XCIpO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBkZWxldGUgY3VyTG9va3VwW3BdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChjdXJPdmVyd3JpdGVQcm9wcyAhPT0gXCJhbGxcIikge1xuICAgICAgICAgICAgY3VyT3ZlcndyaXRlUHJvcHNbcF0gPSAxO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuX2luaXR0ZWQgJiYgIXRoaXMuX3B0ICYmIGZpcnN0UFQgJiYgX2ludGVycnVwdCh0aGlzKTsgLy9pZiBhbGwgdHdlZW5pbmcgcHJvcGVydGllcyBhcmUga2lsbGVkLCBraWxsIHRoZSB0d2Vlbi4gV2l0aG91dCB0aGlzIGxpbmUsIGlmIHRoZXJlJ3MgYSB0d2VlbiB3aXRoIG11bHRpcGxlIHRhcmdldHMgYW5kIHRoZW4geW91IGtpbGxUd2VlbnNPZigpIGVhY2ggdGFyZ2V0IGluZGl2aWR1YWxseSwgdGhlIHR3ZWVuIHdvdWxkIHRlY2huaWNhbGx5IHN0aWxsIHJlbWFpbiBhY3RpdmUgYW5kIGZpcmUgaXRzIG9uQ29tcGxldGUgZXZlbiB0aG91Z2ggdGhlcmUgYXJlbid0IGFueSBtb3JlIHByb3BlcnRpZXMgdHdlZW5pbmcuXG5cbiAgICByZXR1cm4gdGhpcztcbiAgfTtcblxuICBUd2Vlbi50byA9IGZ1bmN0aW9uIHRvKHRhcmdldHMsIHZhcnMpIHtcbiAgICByZXR1cm4gbmV3IFR3ZWVuKHRhcmdldHMsIHZhcnMsIGFyZ3VtZW50c1syXSk7XG4gIH07XG5cbiAgVHdlZW4uZnJvbSA9IGZ1bmN0aW9uIGZyb20odGFyZ2V0cywgdmFycykge1xuICAgIHJldHVybiBfY3JlYXRlVHdlZW5UeXBlKDEsIGFyZ3VtZW50cyk7XG4gIH07XG5cbiAgVHdlZW4uZGVsYXllZENhbGwgPSBmdW5jdGlvbiBkZWxheWVkQ2FsbChkZWxheSwgY2FsbGJhY2ssIHBhcmFtcywgc2NvcGUpIHtcbiAgICByZXR1cm4gbmV3IFR3ZWVuKGNhbGxiYWNrLCAwLCB7XG4gICAgICBpbW1lZGlhdGVSZW5kZXI6IGZhbHNlLFxuICAgICAgbGF6eTogZmFsc2UsXG4gICAgICBvdmVyd3JpdGU6IGZhbHNlLFxuICAgICAgZGVsYXk6IGRlbGF5LFxuICAgICAgb25Db21wbGV0ZTogY2FsbGJhY2ssXG4gICAgICBvblJldmVyc2VDb21wbGV0ZTogY2FsbGJhY2ssXG4gICAgICBvbkNvbXBsZXRlUGFyYW1zOiBwYXJhbXMsXG4gICAgICBvblJldmVyc2VDb21wbGV0ZVBhcmFtczogcGFyYW1zLFxuICAgICAgY2FsbGJhY2tTY29wZTogc2NvcGVcbiAgICB9KTsgLy8gd2UgbXVzdCB1c2Ugb25SZXZlcnNlQ29tcGxldGUgdG9vIGZvciB0aGluZ3MgbGlrZSB0aW1lbGluZS5hZGQoKCkgPT4gey4uLn0pIHdoaWNoIHNob3VsZCBiZSB0cmlnZ2VyZWQgaW4gQk9USCBkaXJlY3Rpb25zIChmb3J3YXJkIGFuZCByZXZlcnNlKVxuICB9O1xuXG4gIFR3ZWVuLmZyb21UbyA9IGZ1bmN0aW9uIGZyb21Ubyh0YXJnZXRzLCBmcm9tVmFycywgdG9WYXJzKSB7XG4gICAgcmV0dXJuIF9jcmVhdGVUd2VlblR5cGUoMiwgYXJndW1lbnRzKTtcbiAgfTtcblxuICBUd2Vlbi5zZXQgPSBmdW5jdGlvbiBzZXQodGFyZ2V0cywgdmFycykge1xuICAgIHZhcnMuZHVyYXRpb24gPSAwO1xuICAgIHZhcnMucmVwZWF0RGVsYXkgfHwgKHZhcnMucmVwZWF0ID0gMCk7XG4gICAgcmV0dXJuIG5ldyBUd2Vlbih0YXJnZXRzLCB2YXJzKTtcbiAgfTtcblxuICBUd2Vlbi5raWxsVHdlZW5zT2YgPSBmdW5jdGlvbiBraWxsVHdlZW5zT2YodGFyZ2V0cywgcHJvcHMsIG9ubHlBY3RpdmUpIHtcbiAgICByZXR1cm4gX2dsb2JhbFRpbWVsaW5lLmtpbGxUd2VlbnNPZih0YXJnZXRzLCBwcm9wcywgb25seUFjdGl2ZSk7XG4gIH07XG5cbiAgcmV0dXJuIFR3ZWVuO1xufShBbmltYXRpb24pO1xuXG5fc2V0RGVmYXVsdHMoVHdlZW4ucHJvdG90eXBlLCB7XG4gIF90YXJnZXRzOiBbXSxcbiAgX2xhenk6IDAsXG4gIF9zdGFydEF0OiAwLFxuICBfb3A6IDAsXG4gIF9vbkluaXQ6IDBcbn0pOyAvL2FkZCB0aGUgcGVydGluZW50IHRpbWVsaW5lIG1ldGhvZHMgdG8gVHdlZW4gaW5zdGFuY2VzIHNvIHRoYXQgdXNlcnMgY2FuIGNoYWluIGNvbnZlbmllbnRseSBhbmQgY3JlYXRlIGEgdGltZWxpbmUgYXV0b21hdGljYWxseS4gKHJlbW92ZWQgZHVlIHRvIGNvbmNlcm5zIHRoYXQgaXQnZCB1bHRpbWF0ZWx5IGFkZCB0byBtb3JlIGNvbmZ1c2lvbiBlc3BlY2lhbGx5IGZvciBiZWdpbm5lcnMpXG4vLyBfZm9yRWFjaE5hbWUoXCJ0byxmcm9tLGZyb21UbyxzZXQsY2FsbCxhZGQsYWRkTGFiZWwsYWRkUGF1c2VcIiwgbmFtZSA9PiB7XG4vLyBcdFR3ZWVuLnByb3RvdHlwZVtuYW1lXSA9IGZ1bmN0aW9uKCkge1xuLy8gXHRcdGxldCB0bCA9IG5ldyBUaW1lbGluZSgpO1xuLy8gXHRcdHJldHVybiBfYWRkVG9UaW1lbGluZSh0bCwgdGhpcylbbmFtZV0uYXBwbHkodGwsIHRvQXJyYXkoYXJndW1lbnRzKSk7XG4vLyBcdH1cbi8vIH0pO1xuLy9mb3IgYmFja3dhcmQgY29tcGF0aWJpbGl0eS4gTGV2ZXJhZ2UgdGhlIHRpbWVsaW5lIGNhbGxzLlxuXG5cbl9mb3JFYWNoTmFtZShcInN0YWdnZXJUbyxzdGFnZ2VyRnJvbSxzdGFnZ2VyRnJvbVRvXCIsIGZ1bmN0aW9uIChuYW1lKSB7XG4gIFR3ZWVuW25hbWVdID0gZnVuY3Rpb24gKCkge1xuICAgIHZhciB0bCA9IG5ldyBUaW1lbGluZSgpLFxuICAgICAgICBwYXJhbXMgPSBfc2xpY2UuY2FsbChhcmd1bWVudHMsIDApO1xuXG4gICAgcGFyYW1zLnNwbGljZShuYW1lID09PSBcInN0YWdnZXJGcm9tVG9cIiA/IDUgOiA0LCAwLCAwKTtcbiAgICByZXR1cm4gdGxbbmFtZV0uYXBwbHkodGwsIHBhcmFtcyk7XG4gIH07XG59KTtcbi8qXG4gKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICogUFJPUFRXRUVOXG4gKiAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICovXG5cblxudmFyIF9zZXR0ZXJQbGFpbiA9IGZ1bmN0aW9uIF9zZXR0ZXJQbGFpbih0YXJnZXQsIHByb3BlcnR5LCB2YWx1ZSkge1xuICByZXR1cm4gdGFyZ2V0W3Byb3BlcnR5XSA9IHZhbHVlO1xufSxcbiAgICBfc2V0dGVyRnVuYyA9IGZ1bmN0aW9uIF9zZXR0ZXJGdW5jKHRhcmdldCwgcHJvcGVydHksIHZhbHVlKSB7XG4gIHJldHVybiB0YXJnZXRbcHJvcGVydHldKHZhbHVlKTtcbn0sXG4gICAgX3NldHRlckZ1bmNXaXRoUGFyYW0gPSBmdW5jdGlvbiBfc2V0dGVyRnVuY1dpdGhQYXJhbSh0YXJnZXQsIHByb3BlcnR5LCB2YWx1ZSwgZGF0YSkge1xuICByZXR1cm4gdGFyZ2V0W3Byb3BlcnR5XShkYXRhLmZwLCB2YWx1ZSk7XG59LFxuICAgIF9zZXR0ZXJBdHRyaWJ1dGUgPSBmdW5jdGlvbiBfc2V0dGVyQXR0cmlidXRlKHRhcmdldCwgcHJvcGVydHksIHZhbHVlKSB7XG4gIHJldHVybiB0YXJnZXQuc2V0QXR0cmlidXRlKHByb3BlcnR5LCB2YWx1ZSk7XG59LFxuICAgIF9nZXRTZXR0ZXIgPSBmdW5jdGlvbiBfZ2V0U2V0dGVyKHRhcmdldCwgcHJvcGVydHkpIHtcbiAgcmV0dXJuIF9pc0Z1bmN0aW9uKHRhcmdldFtwcm9wZXJ0eV0pID8gX3NldHRlckZ1bmMgOiBfaXNVbmRlZmluZWQodGFyZ2V0W3Byb3BlcnR5XSkgJiYgdGFyZ2V0LnNldEF0dHJpYnV0ZSA/IF9zZXR0ZXJBdHRyaWJ1dGUgOiBfc2V0dGVyUGxhaW47XG59LFxuICAgIF9yZW5kZXJQbGFpbiA9IGZ1bmN0aW9uIF9yZW5kZXJQbGFpbihyYXRpbywgZGF0YSkge1xuICByZXR1cm4gZGF0YS5zZXQoZGF0YS50LCBkYXRhLnAsIE1hdGgucm91bmQoKGRhdGEucyArIGRhdGEuYyAqIHJhdGlvKSAqIDEwMDAwMDApIC8gMTAwMDAwMCwgZGF0YSk7XG59LFxuICAgIF9yZW5kZXJCb29sZWFuID0gZnVuY3Rpb24gX3JlbmRlckJvb2xlYW4ocmF0aW8sIGRhdGEpIHtcbiAgcmV0dXJuIGRhdGEuc2V0KGRhdGEudCwgZGF0YS5wLCAhIShkYXRhLnMgKyBkYXRhLmMgKiByYXRpbyksIGRhdGEpO1xufSxcbiAgICBfcmVuZGVyQ29tcGxleFN0cmluZyA9IGZ1bmN0aW9uIF9yZW5kZXJDb21wbGV4U3RyaW5nKHJhdGlvLCBkYXRhKSB7XG4gIHZhciBwdCA9IGRhdGEuX3B0LFxuICAgICAgcyA9IFwiXCI7XG5cbiAgaWYgKCFyYXRpbyAmJiBkYXRhLmIpIHtcbiAgICAvL2IgPSBiZWdpbm5pbmcgc3RyaW5nXG4gICAgcyA9IGRhdGEuYjtcbiAgfSBlbHNlIGlmIChyYXRpbyA9PT0gMSAmJiBkYXRhLmUpIHtcbiAgICAvL2UgPSBlbmRpbmcgc3RyaW5nXG4gICAgcyA9IGRhdGEuZTtcbiAgfSBlbHNlIHtcbiAgICB3aGlsZSAocHQpIHtcbiAgICAgIHMgPSBwdC5wICsgKHB0Lm0gPyBwdC5tKHB0LnMgKyBwdC5jICogcmF0aW8pIDogTWF0aC5yb3VuZCgocHQucyArIHB0LmMgKiByYXRpbykgKiAxMDAwMCkgLyAxMDAwMCkgKyBzOyAvL3dlIHVzZSB0aGUgXCJwXCIgcHJvcGVydHkgZm9yIHRoZSB0ZXh0IGluYmV0d2VlbiAobGlrZSBhIHN1ZmZpeCkuIEFuZCBpbiB0aGUgY29udGV4dCBvZiBhIGNvbXBsZXggc3RyaW5nLCB0aGUgbW9kaWZpZXIgKG0pIGlzIHR5cGljYWxseSBqdXN0IE1hdGgucm91bmQoKSwgbGlrZSBmb3IgUkdCIGNvbG9ycy5cblxuICAgICAgcHQgPSBwdC5fbmV4dDtcbiAgICB9XG5cbiAgICBzICs9IGRhdGEuYzsgLy93ZSB1c2UgdGhlIFwiY1wiIG9mIHRoZSBQcm9wVHdlZW4gdG8gc3RvcmUgdGhlIGZpbmFsIGNodW5rIG9mIG5vbi1udW1lcmljIHRleHQuXG4gIH1cblxuICBkYXRhLnNldChkYXRhLnQsIGRhdGEucCwgcywgZGF0YSk7XG59LFxuICAgIF9yZW5kZXJQcm9wVHdlZW5zID0gZnVuY3Rpb24gX3JlbmRlclByb3BUd2VlbnMocmF0aW8sIGRhdGEpIHtcbiAgdmFyIHB0ID0gZGF0YS5fcHQ7XG5cbiAgd2hpbGUgKHB0KSB7XG4gICAgcHQucihyYXRpbywgcHQuZCk7XG4gICAgcHQgPSBwdC5fbmV4dDtcbiAgfVxufSxcbiAgICBfYWRkUGx1Z2luTW9kaWZpZXIgPSBmdW5jdGlvbiBfYWRkUGx1Z2luTW9kaWZpZXIobW9kaWZpZXIsIHR3ZWVuLCB0YXJnZXQsIHByb3BlcnR5KSB7XG4gIHZhciBwdCA9IHRoaXMuX3B0LFxuICAgICAgbmV4dDtcblxuICB3aGlsZSAocHQpIHtcbiAgICBuZXh0ID0gcHQuX25leHQ7XG4gICAgcHQucCA9PT0gcHJvcGVydHkgJiYgcHQubW9kaWZpZXIobW9kaWZpZXIsIHR3ZWVuLCB0YXJnZXQpO1xuICAgIHB0ID0gbmV4dDtcbiAgfVxufSxcbiAgICBfa2lsbFByb3BUd2VlbnNPZiA9IGZ1bmN0aW9uIF9raWxsUHJvcFR3ZWVuc09mKHByb3BlcnR5KSB7XG4gIHZhciBwdCA9IHRoaXMuX3B0LFxuICAgICAgaGFzTm9uRGVwZW5kZW50UmVtYWluaW5nLFxuICAgICAgbmV4dDtcblxuICB3aGlsZSAocHQpIHtcbiAgICBuZXh0ID0gcHQuX25leHQ7XG5cbiAgICBpZiAocHQucCA9PT0gcHJvcGVydHkgJiYgIXB0Lm9wIHx8IHB0Lm9wID09PSBwcm9wZXJ0eSkge1xuICAgICAgX3JlbW92ZUxpbmtlZExpc3RJdGVtKHRoaXMsIHB0LCBcIl9wdFwiKTtcbiAgICB9IGVsc2UgaWYgKCFwdC5kZXApIHtcbiAgICAgIGhhc05vbkRlcGVuZGVudFJlbWFpbmluZyA9IDE7XG4gICAgfVxuXG4gICAgcHQgPSBuZXh0O1xuICB9XG5cbiAgcmV0dXJuICFoYXNOb25EZXBlbmRlbnRSZW1haW5pbmc7XG59LFxuICAgIF9zZXR0ZXJXaXRoTW9kaWZpZXIgPSBmdW5jdGlvbiBfc2V0dGVyV2l0aE1vZGlmaWVyKHRhcmdldCwgcHJvcGVydHksIHZhbHVlLCBkYXRhKSB7XG4gIGRhdGEubVNldCh0YXJnZXQsIHByb3BlcnR5LCBkYXRhLm0uY2FsbChkYXRhLnR3ZWVuLCB2YWx1ZSwgZGF0YS5tdCksIGRhdGEpO1xufSxcbiAgICBfc29ydFByb3BUd2VlbnNCeVByaW9yaXR5ID0gZnVuY3Rpb24gX3NvcnRQcm9wVHdlZW5zQnlQcmlvcml0eShwYXJlbnQpIHtcbiAgdmFyIHB0ID0gcGFyZW50Ll9wdCxcbiAgICAgIG5leHQsXG4gICAgICBwdDIsXG4gICAgICBmaXJzdCxcbiAgICAgIGxhc3Q7IC8vc29ydHMgdGhlIFByb3BUd2VlbiBsaW5rZWQgbGlzdCBpbiBvcmRlciBvZiBwcmlvcml0eSBiZWNhdXNlIHNvbWUgcGx1Z2lucyBuZWVkIHRvIGRvIHRoZWlyIHdvcmsgYWZ0ZXIgQUxMIG9mIHRoZSBQcm9wVHdlZW5zIHdlcmUgY3JlYXRlZCAobGlrZSBSb3VuZFByb3BzUGx1Z2luIGFuZCBNb2RpZmllcnNQbHVnaW4pXG5cbiAgd2hpbGUgKHB0KSB7XG4gICAgbmV4dCA9IHB0Ll9uZXh0O1xuICAgIHB0MiA9IGZpcnN0O1xuXG4gICAgd2hpbGUgKHB0MiAmJiBwdDIucHIgPiBwdC5wcikge1xuICAgICAgcHQyID0gcHQyLl9uZXh0O1xuICAgIH1cblxuICAgIGlmIChwdC5fcHJldiA9IHB0MiA/IHB0Mi5fcHJldiA6IGxhc3QpIHtcbiAgICAgIHB0Ll9wcmV2Ll9uZXh0ID0gcHQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIGZpcnN0ID0gcHQ7XG4gICAgfVxuXG4gICAgaWYgKHB0Ll9uZXh0ID0gcHQyKSB7XG4gICAgICBwdDIuX3ByZXYgPSBwdDtcbiAgICB9IGVsc2Uge1xuICAgICAgbGFzdCA9IHB0O1xuICAgIH1cblxuICAgIHB0ID0gbmV4dDtcbiAgfVxuXG4gIHBhcmVudC5fcHQgPSBmaXJzdDtcbn07IC8vUHJvcFR3ZWVuIGtleTogdCA9IHRhcmdldCwgcCA9IHByb3AsIHIgPSByZW5kZXJlciwgZCA9IGRhdGEsIHMgPSBzdGFydCwgYyA9IGNoYW5nZSwgb3AgPSBvdmVyd3JpdGVQcm9wZXJ0eSAoT05MWSBwb3B1bGF0ZWQgd2hlbiBpdCdzIGRpZmZlcmVudCB0aGFuIHApLCBwciA9IHByaW9yaXR5LCBfbmV4dC9fcHJldiBmb3IgdGhlIGxpbmtlZCBsaXN0IHNpYmxpbmdzLCBzZXQgPSBzZXR0ZXIsIG0gPSBtb2RpZmllciwgbVNldCA9IG1vZGlmaWVyU2V0dGVyICh0aGUgb3JpZ2luYWwgc2V0dGVyLCBiZWZvcmUgYSBtb2RpZmllciB3YXMgYWRkZWQpXG5cblxuZXhwb3J0IHZhciBQcm9wVHdlZW4gPSAvKiNfX1BVUkVfXyovZnVuY3Rpb24gKCkge1xuICBmdW5jdGlvbiBQcm9wVHdlZW4obmV4dCwgdGFyZ2V0LCBwcm9wLCBzdGFydCwgY2hhbmdlLCByZW5kZXJlciwgZGF0YSwgc2V0dGVyLCBwcmlvcml0eSkge1xuICAgIHRoaXMudCA9IHRhcmdldDtcbiAgICB0aGlzLnMgPSBzdGFydDtcbiAgICB0aGlzLmMgPSBjaGFuZ2U7XG4gICAgdGhpcy5wID0gcHJvcDtcbiAgICB0aGlzLnIgPSByZW5kZXJlciB8fCBfcmVuZGVyUGxhaW47XG4gICAgdGhpcy5kID0gZGF0YSB8fCB0aGlzO1xuICAgIHRoaXMuc2V0ID0gc2V0dGVyIHx8IF9zZXR0ZXJQbGFpbjtcbiAgICB0aGlzLnByID0gcHJpb3JpdHkgfHwgMDtcbiAgICB0aGlzLl9uZXh0ID0gbmV4dDtcblxuICAgIGlmIChuZXh0KSB7XG4gICAgICBuZXh0Ll9wcmV2ID0gdGhpcztcbiAgICB9XG4gIH1cblxuICB2YXIgX3Byb3RvNCA9IFByb3BUd2Vlbi5wcm90b3R5cGU7XG5cbiAgX3Byb3RvNC5tb2RpZmllciA9IGZ1bmN0aW9uIG1vZGlmaWVyKGZ1bmMsIHR3ZWVuLCB0YXJnZXQpIHtcbiAgICB0aGlzLm1TZXQgPSB0aGlzLm1TZXQgfHwgdGhpcy5zZXQ7IC8vaW4gY2FzZSBpdCB3YXMgYWxyZWFkeSBzZXQgKGEgUHJvcFR3ZWVuIGNhbiBvbmx5IGhhdmUgb25lIG1vZGlmaWVyKVxuXG4gICAgdGhpcy5zZXQgPSBfc2V0dGVyV2l0aE1vZGlmaWVyO1xuICAgIHRoaXMubSA9IGZ1bmM7XG4gICAgdGhpcy5tdCA9IHRhcmdldDsgLy9tb2RpZmllciB0YXJnZXRcblxuICAgIHRoaXMudHdlZW4gPSB0d2VlbjtcbiAgfTtcblxuICByZXR1cm4gUHJvcFR3ZWVuO1xufSgpOyAvL0luaXRpYWxpemF0aW9uIHRhc2tzXG5cbl9mb3JFYWNoTmFtZShfY2FsbGJhY2tOYW1lcyArIFwicGFyZW50LGR1cmF0aW9uLGVhc2UsZGVsYXksb3ZlcndyaXRlLHJ1bkJhY2t3YXJkcyxzdGFydEF0LHlveW8saW1tZWRpYXRlUmVuZGVyLHJlcGVhdCxyZXBlYXREZWxheSxkYXRhLHBhdXNlZCxyZXZlcnNlZCxsYXp5LGNhbGxiYWNrU2NvcGUsc3RyaW5nRmlsdGVyLGlkLHlveW9FYXNlLHN0YWdnZXIsaW5oZXJpdCxyZXBlYXRSZWZyZXNoLGtleWZyYW1lcyxhdXRvUmV2ZXJ0LHNjcm9sbFRyaWdnZXIsZWFzZVJldmVyc2VcIiwgZnVuY3Rpb24gKG5hbWUpIHtcbiAgcmV0dXJuIF9yZXNlcnZlZFByb3BzW25hbWVdID0gMTtcbn0pO1xuXG5fZ2xvYmFscy5Ud2Vlbk1heCA9IF9nbG9iYWxzLlR3ZWVuTGl0ZSA9IFR3ZWVuO1xuX2dsb2JhbHMuVGltZWxpbmVMaXRlID0gX2dsb2JhbHMuVGltZWxpbmVNYXggPSBUaW1lbGluZTtcbl9nbG9iYWxUaW1lbGluZSA9IG5ldyBUaW1lbGluZSh7XG4gIHNvcnRDaGlsZHJlbjogZmFsc2UsXG4gIGRlZmF1bHRzOiBfZGVmYXVsdHMsXG4gIGF1dG9SZW1vdmVDaGlsZHJlbjogdHJ1ZSxcbiAgaWQ6IFwicm9vdFwiLFxuICBzbW9vdGhDaGlsZFRpbWluZzogdHJ1ZVxufSk7XG5fY29uZmlnLnN0cmluZ0ZpbHRlciA9IF9jb2xvclN0cmluZ0ZpbHRlcjtcblxudmFyIF9tZWRpYSA9IFtdLFxuICAgIF9saXN0ZW5lcnMgPSB7fSxcbiAgICBfZW1wdHlBcnJheSA9IFtdLFxuICAgIF9sYXN0TWVkaWFUaW1lID0gMCxcbiAgICBfY29udGV4dElEID0gMCxcbiAgICBfZGlzcGF0Y2ggPSBmdW5jdGlvbiBfZGlzcGF0Y2godHlwZSkge1xuICByZXR1cm4gKF9saXN0ZW5lcnNbdHlwZV0gfHwgX2VtcHR5QXJyYXkpLm1hcChmdW5jdGlvbiAoZikge1xuICAgIHJldHVybiBmKCk7XG4gIH0pO1xufSxcbiAgICBfb25NZWRpYUNoYW5nZSA9IGZ1bmN0aW9uIF9vbk1lZGlhQ2hhbmdlKCkge1xuICB2YXIgdGltZSA9IERhdGUubm93KCksXG4gICAgICBtYXRjaGVzID0gW107XG5cbiAgaWYgKHRpbWUgLSBfbGFzdE1lZGlhVGltZSA+IDIpIHtcbiAgICBfZGlzcGF0Y2goXCJtYXRjaE1lZGlhSW5pdFwiKTtcblxuICAgIF9tZWRpYS5mb3JFYWNoKGZ1bmN0aW9uIChjKSB7XG4gICAgICB2YXIgcXVlcmllcyA9IGMucXVlcmllcyxcbiAgICAgICAgICBjb25kaXRpb25zID0gYy5jb25kaXRpb25zLFxuICAgICAgICAgIG1hdGNoLFxuICAgICAgICAgIHAsXG4gICAgICAgICAgYW55TWF0Y2gsXG4gICAgICAgICAgdG9nZ2xlZDtcblxuICAgICAgZm9yIChwIGluIHF1ZXJpZXMpIHtcbiAgICAgICAgbWF0Y2ggPSBfd2luLm1hdGNoTWVkaWEocXVlcmllc1twXSkubWF0Y2hlczsgLy8gRmlyZWZveCBkb2Vzbid0IHVwZGF0ZSB0aGUgXCJtYXRjaGVzXCIgcHJvcGVydHkgb2YgdGhlIE1lZGlhUXVlcnlMaXN0IG9iamVjdCBjb3JyZWN0bHkgLSBpdCBvbmx5IGRvZXMgc28gYXMgaXQgY2FsbHMgaXRzIGNoYW5nZSBoYW5kbGVyIC0gc28gd2UgbXVzdCByZS1jcmVhdGUgYSBtZWRpYSBxdWVyeSBoZXJlIHRvIGVuc3VyZSBpdCdzIGFjY3VyYXRlLlxuXG4gICAgICAgIG1hdGNoICYmIChhbnlNYXRjaCA9IDEpO1xuXG4gICAgICAgIGlmIChtYXRjaCAhPT0gY29uZGl0aW9uc1twXSkge1xuICAgICAgICAgIGNvbmRpdGlvbnNbcF0gPSBtYXRjaDtcbiAgICAgICAgICB0b2dnbGVkID0gMTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodG9nZ2xlZCkge1xuICAgICAgICBjLnJldmVydCgpO1xuICAgICAgICBhbnlNYXRjaCAmJiBtYXRjaGVzLnB1c2goYyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBfZGlzcGF0Y2goXCJtYXRjaE1lZGlhUmV2ZXJ0XCIpO1xuXG4gICAgbWF0Y2hlcy5mb3JFYWNoKGZ1bmN0aW9uIChjKSB7XG4gICAgICByZXR1cm4gYy5vbk1hdGNoKGMsIGZ1bmN0aW9uIChmdW5jKSB7XG4gICAgICAgIHJldHVybiBjLmFkZChudWxsLCBmdW5jKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICAgIF9sYXN0TWVkaWFUaW1lID0gdGltZTtcblxuICAgIF9kaXNwYXRjaChcIm1hdGNoTWVkaWFcIik7XG4gIH1cbn07XG5cbnZhciBDb250ZXh0ID0gLyojX19QVVJFX18qL2Z1bmN0aW9uICgpIHtcbiAgZnVuY3Rpb24gQ29udGV4dChmdW5jLCBzY29wZSkge1xuICAgIHRoaXMuc2VsZWN0b3IgPSBzY29wZSAmJiBzZWxlY3RvcihzY29wZSk7XG4gICAgdGhpcy5kYXRhID0gW107XG4gICAgdGhpcy5fciA9IFtdOyAvLyByZXR1cm5lZC9jbGVhbnVwIGZ1bmN0aW9uc1xuXG4gICAgdGhpcy5pc1JldmVydGVkID0gZmFsc2U7XG4gICAgdGhpcy5pZCA9IF9jb250ZXh0SUQrKzsgLy8gdG8gd29yayBhcm91bmQgaXNzdWVzIHRoYXQgZnJhbWV3b3JrcyBsaWtlIFZ1ZSBjYXVzZSBieSBtYWtpbmcgdGhpbmdzIGludG8gUHJveGllcyB3aGljaCBtYWtlIGl0IGltcG9zc2libGUgdG8gZG8gc29tZXRoaW5nIGxpa2UgX21lZGlhLmluZGV4T2YodGhpcykgYmVjYXVzZSBcInRoaXNcIiB3b3VsZCBubyBsb25nZXIgcmVmZXIgdG8gdGhlIENvbnRleHQgaW5zdGFuY2UgaXRzZWxmIC0gaXQnZCByZWZlciB0byBhIFByb3h5ISBXZSBuZWVkZWQgYSB3YXkgdG8gaWRlbnRpZnkgdGhlIGNvbnRleHQgdW5pcXVlbHlcblxuICAgIGZ1bmMgJiYgdGhpcy5hZGQoZnVuYyk7XG4gIH1cblxuICB2YXIgX3Byb3RvNSA9IENvbnRleHQucHJvdG90eXBlO1xuXG4gIF9wcm90bzUuYWRkID0gZnVuY3Rpb24gYWRkKG5hbWUsIGZ1bmMsIHNjb3BlKSB7XG4gICAgLy8gcG9zc2libGUgZnV0dXJlIGFkZGl0aW9uIGlmIHdlIG5lZWQgdGhlIGFiaWxpdHkgdG8gYWRkKCkgYW4gYW5pbWF0aW9uIHRvIGEgY29udGV4dCBhbmQgZm9yIHdoYXRldmVyIHJlYXNvbiBjYW5ub3QgY3JlYXRlIHRoYXQgYW5pbWF0aW9uIGluc2lkZSBvZiBhIGNvbnRleHQuYWRkKCgpID0+IHsuLi59KSBmdW5jdGlvbi5cbiAgICAvLyBpZiAobmFtZSAmJiBfaXNGdW5jdGlvbihuYW1lLnJldmVydCkpIHtcbiAgICAvLyBcdHRoaXMuZGF0YS5wdXNoKG5hbWUpO1xuICAgIC8vIFx0cmV0dXJuIChuYW1lLl9jdHggPSB0aGlzKTtcbiAgICAvLyB9XG4gICAgaWYgKF9pc0Z1bmN0aW9uKG5hbWUpKSB7XG4gICAgICBzY29wZSA9IGZ1bmM7XG4gICAgICBmdW5jID0gbmFtZTtcbiAgICAgIG5hbWUgPSBfaXNGdW5jdGlvbjtcbiAgICB9XG5cbiAgICB2YXIgc2VsZiA9IHRoaXMsXG4gICAgICAgIGYgPSBmdW5jdGlvbiBmKCkge1xuICAgICAgdmFyIHByZXYgPSBfY29udGV4dCxcbiAgICAgICAgICBwcmV2U2VsZWN0b3IgPSBzZWxmLnNlbGVjdG9yLFxuICAgICAgICAgIHJlc3VsdDtcbiAgICAgIHByZXYgJiYgcHJldiAhPT0gc2VsZiAmJiBwcmV2LmRhdGEucHVzaChzZWxmKTtcbiAgICAgIHNjb3BlICYmIChzZWxmLnNlbGVjdG9yID0gc2VsZWN0b3Ioc2NvcGUpKTtcbiAgICAgIF9jb250ZXh0ID0gc2VsZjtcbiAgICAgIHJlc3VsdCA9IGZ1bmMuYXBwbHkoc2VsZiwgYXJndW1lbnRzKTtcbiAgICAgIF9pc0Z1bmN0aW9uKHJlc3VsdCkgJiYgc2VsZi5fci5wdXNoKHJlc3VsdCk7XG4gICAgICBfY29udGV4dCA9IHByZXY7XG4gICAgICBzZWxmLnNlbGVjdG9yID0gcHJldlNlbGVjdG9yO1xuICAgICAgc2VsZi5pc1JldmVydGVkID0gZmFsc2U7XG4gICAgICByZXR1cm4gcmVzdWx0O1xuICAgIH07XG5cbiAgICBzZWxmLmxhc3QgPSBmO1xuICAgIHJldHVybiBuYW1lID09PSBfaXNGdW5jdGlvbiA/IGYoc2VsZiwgZnVuY3Rpb24gKGZ1bmMpIHtcbiAgICAgIHJldHVybiBzZWxmLmFkZChudWxsLCBmdW5jKTtcbiAgICB9KSA6IG5hbWUgPyBzZWxmW25hbWVdID0gZiA6IGY7XG4gIH07XG5cbiAgX3Byb3RvNS5pZ25vcmUgPSBmdW5jdGlvbiBpZ25vcmUoZnVuYykge1xuICAgIHZhciBwcmV2ID0gX2NvbnRleHQ7XG4gICAgX2NvbnRleHQgPSBudWxsO1xuICAgIGZ1bmModGhpcyk7XG4gICAgX2NvbnRleHQgPSBwcmV2O1xuICB9O1xuXG4gIF9wcm90bzUuZ2V0VHdlZW5zID0gZnVuY3Rpb24gZ2V0VHdlZW5zKCkge1xuICAgIHZhciBhID0gW107XG4gICAgdGhpcy5kYXRhLmZvckVhY2goZnVuY3Rpb24gKGUpIHtcbiAgICAgIHJldHVybiBlIGluc3RhbmNlb2YgQ29udGV4dCA/IGEucHVzaC5hcHBseShhLCBlLmdldFR3ZWVucygpKSA6IGUgaW5zdGFuY2VvZiBUd2VlbiAmJiAhKGUucGFyZW50ICYmIGUucGFyZW50LmRhdGEgPT09IFwibmVzdGVkXCIpICYmIGEucHVzaChlKTtcbiAgICB9KTtcbiAgICByZXR1cm4gYTtcbiAgfTtcblxuICBfcHJvdG81LmNsZWFyID0gZnVuY3Rpb24gY2xlYXIoKSB7XG4gICAgdGhpcy5fci5sZW5ndGggPSB0aGlzLmRhdGEubGVuZ3RoID0gMDtcbiAgfTtcblxuICBfcHJvdG81LmtpbGwgPSBmdW5jdGlvbiBraWxsKHJldmVydCwgbWF0Y2hNZWRpYSkge1xuICAgIHZhciBfdGhpczQgPSB0aGlzO1xuXG4gICAgaWYgKHJldmVydCkge1xuICAgICAgKGZ1bmN0aW9uICgpIHtcbiAgICAgICAgdmFyIHR3ZWVucyA9IF90aGlzNC5nZXRUd2VlbnMoKSxcbiAgICAgICAgICAgIGkgPSBfdGhpczQuZGF0YS5sZW5ndGgsXG4gICAgICAgICAgICB0O1xuXG4gICAgICAgIHdoaWxlIChpLS0pIHtcbiAgICAgICAgICAvLyBGbGlwIHBsdWdpbiB0d2VlbnMgYXJlIHZlcnkgZGlmZmVyZW50IGluIHRoYXQgdGhleSBzaG91bGQgYWN0dWFsbHkgYmUgcHVzaGVkIHRvIHRoZWlyIGVuZC4gVGhlIHBsdWdpbiByZXBsYWNlcyB0aGUgdGltZWxpbmUncyAucmV2ZXJ0KCkgbWV0aG9kIHRvIGRvIGV4YWN0bHkgdGhhdC4gQnV0IHdlIGFsc28gbmVlZCB0byByZW1vdmUgYW55IG9mIHRob3NlIG5lc3RlZCB0d2VlbnMgaW5zaWRlIHRoZSBmbGlwIHRpbWVsaW5lIHNvIHRoYXQgdGhleSBkb24ndCBnZXQgaW5kaXZpZHVhbGx5IHJldmVydGVkLlxuICAgICAgICAgIHQgPSBfdGhpczQuZGF0YVtpXTtcblxuICAgICAgICAgIGlmICh0LmRhdGEgPT09IFwiaXNGbGlwXCIpIHtcbiAgICAgICAgICAgIHQucmV2ZXJ0KCk7XG4gICAgICAgICAgICB0LmdldENoaWxkcmVuKHRydWUsIHRydWUsIGZhbHNlKS5mb3JFYWNoKGZ1bmN0aW9uICh0d2Vlbikge1xuICAgICAgICAgICAgICByZXR1cm4gdHdlZW5zLnNwbGljZSh0d2VlbnMuaW5kZXhPZih0d2VlbiksIDEpO1xuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9IC8vIHNhdmUgYXMgYW4gb2JqZWN0IHNvIHRoYXQgd2UgY2FuIGNhY2hlIHRoZSBnbG9iYWxUaW1lIGZvciBlYWNoIHR3ZWVuIHRvIG9wdGltaXplIHBlcmZvcm1hbmNlIGR1cmluZyB0aGUgc29ydFxuXG5cbiAgICAgICAgdHdlZW5zLm1hcChmdW5jdGlvbiAodCkge1xuICAgICAgICAgIHJldHVybiB7XG4gICAgICAgICAgICBnOiB0Ll9kdXIgfHwgdC5fZGVsYXkgfHwgdC5fc2F0ICYmICF0Ll9zYXQudmFycy5pbW1lZGlhdGVSZW5kZXIgPyB0Lmdsb2JhbFRpbWUoMCkgOiAtSW5maW5pdHksXG4gICAgICAgICAgICB0OiB0XG4gICAgICAgICAgfTtcbiAgICAgICAgfSkuc29ydChmdW5jdGlvbiAoYSwgYikge1xuICAgICAgICAgIHJldHVybiBiLmcgLSBhLmcgfHwgLUluZmluaXR5O1xuICAgICAgICB9KS5mb3JFYWNoKGZ1bmN0aW9uIChvKSB7XG4gICAgICAgICAgcmV0dXJuIG8udC5yZXZlcnQocmV2ZXJ0KTtcbiAgICAgICAgfSk7IC8vIG5vdGU6IGFsbCBvZiB0aGUgX3N0YXJ0QXQgdHdlZW5zIHNob3VsZCBiZSByZXZlcnRlZCBpbiByZXZlcnNlIG9yZGVyIHRoYXQgdGhleSB3ZXJlIGNyZWF0ZWQsIGFuZCB0aGV5J2xsIGFsbCBoYXZlIHRoZSBzYW1lIGdsb2JhbFRpbWUgKC0xKSBzbyB0aGUgXCIgfHwgLTFcIiBpbiB0aGUgc29ydCBrZWVwcyB0aGUgb3JkZXIgcHJvcGVybHkuXG5cbiAgICAgICAgaSA9IF90aGlzNC5kYXRhLmxlbmd0aDtcblxuICAgICAgICB3aGlsZSAoaS0tKSB7XG4gICAgICAgICAgLy8gbWFrZSBzdXJlIHdlIGxvb3AgYmFja3dhcmRzIHNvIHRoYXQsIGZvciBleGFtcGxlLCBTcGxpdFRleHRzIHRoYXQgd2VyZSBjcmVhdGVkIGxhdGVyIG9uIHRoZSBzYW1lIGVsZW1lbnQgZ2V0IHJldmVydGVkIGZpcnN0XG4gICAgICAgICAgdCA9IF90aGlzNC5kYXRhW2ldO1xuXG4gICAgICAgICAgaWYgKHQgaW5zdGFuY2VvZiBUaW1lbGluZSkge1xuICAgICAgICAgICAgaWYgKHQuZGF0YSAhPT0gXCJuZXN0ZWRcIikge1xuICAgICAgICAgICAgICB0LnNjcm9sbFRyaWdnZXIgJiYgdC5zY3JvbGxUcmlnZ2VyLnJldmVydCgpO1xuICAgICAgICAgICAgICB0LmtpbGwoKTsgLy8gZG9uJ3QgcmV2ZXJ0KCkgdGhlIHRpbWVsaW5lIGJlY2F1c2UgdGhhdCdzIGR1cGxpY2F0aW5nIGVmZm9ydHMgc2luY2Ugd2UgYWxyZWFkeSByZXZlcnRlZCBhbGwgdGhlIHR3ZWVuc1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAhKHQgaW5zdGFuY2VvZiBUd2VlbikgJiYgdC5yZXZlcnQgJiYgdC5yZXZlcnQocmV2ZXJ0KTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBfdGhpczQuX3IuZm9yRWFjaChmdW5jdGlvbiAoZikge1xuICAgICAgICAgIHJldHVybiBmKHJldmVydCwgX3RoaXM0KTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgX3RoaXM0LmlzUmV2ZXJ0ZWQgPSB0cnVlO1xuICAgICAgfSkoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5kYXRhLmZvckVhY2goZnVuY3Rpb24gKGUpIHtcbiAgICAgICAgcmV0dXJuIGUua2lsbCAmJiBlLmtpbGwoKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuY2xlYXIoKTtcblxuICAgIGlmIChtYXRjaE1lZGlhKSB7XG4gICAgICB2YXIgaSA9IF9tZWRpYS5sZW5ndGg7XG5cbiAgICAgIHdoaWxlIChpLS0pIHtcbiAgICAgICAgLy8gcHJldmlvdXNseSwgd2UgY2hlY2tlZCBfbWVkaWEuaW5kZXhPZih0aGlzKSwgYnV0IHNvbWUgZnJhbWV3b3JrcyBsaWtlIFZ1ZSBlbmZvcmNlIFByb3h5IG9iamVjdHMgdGhhdCBtYWtlIGl0IGltcG9zc2libGUgdG8gZ2V0IHRoZSBwcm9wZXIgcmVzdWx0IHRoYXQgd2F5LCBzbyB3ZSBtdXN0IHVzZSBhIHVuaXF1ZSBJRCBudW1iZXIgaW5zdGVhZC5cbiAgICAgICAgX21lZGlhW2ldLmlkID09PSB0aGlzLmlkICYmIF9tZWRpYS5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuX21xcyAmJiB0aGlzLl9tcXMuZm9yRWFjaChmdW5jdGlvbiAobXEpIHtcbiAgICAgICAgcmV0dXJuIG1xLnJlbW92ZUxpc3RlbmVyID8gbXEucmVtb3ZlTGlzdGVuZXIoX29uTWVkaWFDaGFuZ2UpIDogbXEucmVtb3ZlRXZlbnRMaXN0ZW5lcihcImNoYW5nZVwiLCBfb25NZWRpYUNoYW5nZSk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuX21xcyA9IG51bGw7XG4gICAgfVxuICB9IC8vIGtpbGxXaXRoQ2xlYW51cCgpIHtcbiAgLy8gXHR0aGlzLmtpbGwoKTtcbiAgLy8gXHR0aGlzLl9yLmZvckVhY2goZiA9PiBmKGZhbHNlLCB0aGlzKSk7XG4gIC8vIH1cbiAgO1xuXG4gIF9wcm90bzUucmV2ZXJ0ID0gZnVuY3Rpb24gcmV2ZXJ0KGNvbmZpZykge1xuICAgIHRoaXMua2lsbChjb25maWcgfHwge30pO1xuICB9O1xuXG4gIHJldHVybiBDb250ZXh0O1xufSgpO1xuXG52YXIgTWF0Y2hNZWRpYSA9IC8qI19fUFVSRV9fKi9mdW5jdGlvbiAoKSB7XG4gIGZ1bmN0aW9uIE1hdGNoTWVkaWEoc2NvcGUpIHtcbiAgICB0aGlzLmNvbnRleHRzID0gW107XG4gICAgdGhpcy5zY29wZSA9IHNjb3BlO1xuICAgIF9jb250ZXh0ICYmIF9jb250ZXh0LmRhdGEucHVzaCh0aGlzKTtcbiAgfVxuXG4gIHZhciBfcHJvdG82ID0gTWF0Y2hNZWRpYS5wcm90b3R5cGU7XG5cbiAgX3Byb3RvNi5hZGQgPSBmdW5jdGlvbiBhZGQoY29uZGl0aW9ucywgZnVuYywgc2NvcGUpIHtcbiAgICBfaXNPYmplY3QoY29uZGl0aW9ucykgfHwgKGNvbmRpdGlvbnMgPSB7XG4gICAgICBtYXRjaGVzOiBjb25kaXRpb25zXG4gICAgfSk7XG4gICAgdmFyIGNvbnRleHQgPSBuZXcgQ29udGV4dCgwLCBzY29wZSB8fCB0aGlzLnNjb3BlKSxcbiAgICAgICAgY29uZCA9IGNvbnRleHQuY29uZGl0aW9ucyA9IHt9LFxuICAgICAgICBtcSxcbiAgICAgICAgcCxcbiAgICAgICAgYWN0aXZlO1xuICAgIF9jb250ZXh0ICYmICFjb250ZXh0LnNlbGVjdG9yICYmIChjb250ZXh0LnNlbGVjdG9yID0gX2NvbnRleHQuc2VsZWN0b3IpOyAvLyBpbiBjYXNlIGEgY29udGV4dCBpcyBjcmVhdGVkIGluc2lkZSBhIGNvbnRleHQuIExpa2UgYSBnc2FwLm1hdGNoTWVkaWEoKSB0aGF0J3MgaW5zaWRlIGEgc2NvcGVkIGdzYXAuY29udGV4dCgpXG5cbiAgICB0aGlzLmNvbnRleHRzLnB1c2goY29udGV4dCk7XG4gICAgZnVuYyA9IGNvbnRleHQuYWRkKFwib25NYXRjaFwiLCBmdW5jKTtcbiAgICBjb250ZXh0LnF1ZXJpZXMgPSBjb25kaXRpb25zO1xuXG4gICAgZm9yIChwIGluIGNvbmRpdGlvbnMpIHtcbiAgICAgIGlmIChwID09PSBcImFsbFwiKSB7XG4gICAgICAgIGFjdGl2ZSA9IDE7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBtcSA9IF93aW4ubWF0Y2hNZWRpYShjb25kaXRpb25zW3BdKTtcblxuICAgICAgICBpZiAobXEpIHtcbiAgICAgICAgICBfbWVkaWEuaW5kZXhPZihjb250ZXh0KSA8IDAgJiYgX21lZGlhLnB1c2goY29udGV4dCk7XG4gICAgICAgICAgKGNvbmRbcF0gPSBtcS5tYXRjaGVzKSAmJiAoYWN0aXZlID0gMSk7XG4gICAgICAgICAgbXEuYWRkTGlzdGVuZXIgPyBtcS5hZGRMaXN0ZW5lcihfb25NZWRpYUNoYW5nZSkgOiBtcS5hZGRFdmVudExpc3RlbmVyKFwiY2hhbmdlXCIsIF9vbk1lZGlhQ2hhbmdlKTtcbiAgICAgICAgICAoY29udGV4dC5fbXFzIHx8IChjb250ZXh0Ll9tcXMgPSBbXSkpLnB1c2gobXEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgYWN0aXZlICYmIGZ1bmMoY29udGV4dCwgZnVuY3Rpb24gKGYpIHtcbiAgICAgIHJldHVybiBjb250ZXh0LmFkZChudWxsLCBmKTtcbiAgICB9KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfSAvLyByZWZyZXNoKCkge1xuICAvLyBcdGxldCB0aW1lID0gX2xhc3RNZWRpYVRpbWUsXG4gIC8vIFx0XHRtZWRpYSA9IF9tZWRpYTtcbiAgLy8gXHRfbGFzdE1lZGlhVGltZSA9IC0xO1xuICAvLyBcdF9tZWRpYSA9IHRoaXMuY29udGV4dHM7XG4gIC8vIFx0X29uTWVkaWFDaGFuZ2UoKTtcbiAgLy8gXHRfbGFzdE1lZGlhVGltZSA9IHRpbWU7XG4gIC8vIFx0X21lZGlhID0gbWVkaWE7XG4gIC8vIH1cbiAgO1xuXG4gIF9wcm90bzYucmV2ZXJ0ID0gZnVuY3Rpb24gcmV2ZXJ0KGNvbmZpZykge1xuICAgIHRoaXMua2lsbChjb25maWcgfHwge30pO1xuICB9O1xuXG4gIF9wcm90bzYua2lsbCA9IGZ1bmN0aW9uIGtpbGwocmV2ZXJ0KSB7XG4gICAgdGhpcy5jb250ZXh0cy5mb3JFYWNoKGZ1bmN0aW9uIChjKSB7XG4gICAgICByZXR1cm4gYy5raWxsKHJldmVydCwgdHJ1ZSk7XG4gICAgfSk7XG4gIH07XG5cbiAgcmV0dXJuIE1hdGNoTWVkaWE7XG59KCk7XG4vKlxuICogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiAqIEdTQVBcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKi9cblxuXG52YXIgX2dzYXAgPSB7XG4gIHJlZ2lzdGVyUGx1Z2luOiBmdW5jdGlvbiByZWdpc3RlclBsdWdpbigpIHtcbiAgICBmb3IgKHZhciBfbGVuMiA9IGFyZ3VtZW50cy5sZW5ndGgsIGFyZ3MgPSBuZXcgQXJyYXkoX2xlbjIpLCBfa2V5MiA9IDA7IF9rZXkyIDwgX2xlbjI7IF9rZXkyKyspIHtcbiAgICAgIGFyZ3NbX2tleTJdID0gYXJndW1lbnRzW19rZXkyXTtcbiAgICB9XG5cbiAgICBhcmdzLmZvckVhY2goZnVuY3Rpb24gKGNvbmZpZykge1xuICAgICAgcmV0dXJuIF9jcmVhdGVQbHVnaW4oY29uZmlnKTtcbiAgICB9KTtcbiAgfSxcbiAgdGltZWxpbmU6IGZ1bmN0aW9uIHRpbWVsaW5lKHZhcnMpIHtcbiAgICByZXR1cm4gbmV3IFRpbWVsaW5lKHZhcnMpO1xuICB9LFxuICBnZXRUd2VlbnNPZjogZnVuY3Rpb24gZ2V0VHdlZW5zT2YodGFyZ2V0cywgb25seUFjdGl2ZSkge1xuICAgIHJldHVybiBfZ2xvYmFsVGltZWxpbmUuZ2V0VHdlZW5zT2YodGFyZ2V0cywgb25seUFjdGl2ZSk7XG4gIH0sXG4gIGdldFByb3BlcnR5OiBmdW5jdGlvbiBnZXRQcm9wZXJ0eSh0YXJnZXQsIHByb3BlcnR5LCB1bml0LCB1bmNhY2hlKSB7XG4gICAgX2lzU3RyaW5nKHRhcmdldCkgJiYgKHRhcmdldCA9IHRvQXJyYXkodGFyZ2V0KVswXSk7IC8vaW4gY2FzZSBzZWxlY3RvciB0ZXh0IG9yIGFuIGFycmF5IGlzIHBhc3NlZCBpblxuXG4gICAgdmFyIGdldHRlciA9IF9nZXRDYWNoZSh0YXJnZXQgfHwge30pLmdldCxcbiAgICAgICAgZm9ybWF0ID0gdW5pdCA/IF9wYXNzVGhyb3VnaCA6IF9udW1lcmljSWZQb3NzaWJsZTtcblxuICAgIHVuaXQgPT09IFwibmF0aXZlXCIgJiYgKHVuaXQgPSBcIlwiKTtcbiAgICByZXR1cm4gIXRhcmdldCA/IHRhcmdldCA6ICFwcm9wZXJ0eSA/IGZ1bmN0aW9uIChwcm9wZXJ0eSwgdW5pdCwgdW5jYWNoZSkge1xuICAgICAgcmV0dXJuIGZvcm1hdCgoX3BsdWdpbnNbcHJvcGVydHldICYmIF9wbHVnaW5zW3Byb3BlcnR5XS5nZXQgfHwgZ2V0dGVyKSh0YXJnZXQsIHByb3BlcnR5LCB1bml0LCB1bmNhY2hlKSk7XG4gICAgfSA6IGZvcm1hdCgoX3BsdWdpbnNbcHJvcGVydHldICYmIF9wbHVnaW5zW3Byb3BlcnR5XS5nZXQgfHwgZ2V0dGVyKSh0YXJnZXQsIHByb3BlcnR5LCB1bml0LCB1bmNhY2hlKSk7XG4gIH0sXG4gIHF1aWNrU2V0dGVyOiBmdW5jdGlvbiBxdWlja1NldHRlcih0YXJnZXQsIHByb3BlcnR5LCB1bml0KSB7XG4gICAgdGFyZ2V0ID0gdG9BcnJheSh0YXJnZXQpO1xuXG4gICAgaWYgKHRhcmdldC5sZW5ndGggPiAxKSB7XG4gICAgICB2YXIgc2V0dGVycyA9IHRhcmdldC5tYXAoZnVuY3Rpb24gKHQpIHtcbiAgICAgICAgcmV0dXJuIGdzYXAucXVpY2tTZXR0ZXIodCwgcHJvcGVydHksIHVuaXQpO1xuICAgICAgfSksXG4gICAgICAgICAgbCA9IHNldHRlcnMubGVuZ3RoO1xuICAgICAgcmV0dXJuIGZ1bmN0aW9uICh2YWx1ZSkge1xuICAgICAgICB2YXIgaSA9IGw7XG5cbiAgICAgICAgd2hpbGUgKGktLSkge1xuICAgICAgICAgIHNldHRlcnNbaV0odmFsdWUpO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgIH1cblxuICAgIHRhcmdldCA9IHRhcmdldFswXSB8fCB7fTtcblxuICAgIHZhciBQbHVnaW4gPSBfcGx1Z2luc1twcm9wZXJ0eV0sXG4gICAgICAgIGNhY2hlID0gX2dldENhY2hlKHRhcmdldCksXG4gICAgICAgIHAgPSBjYWNoZS5oYXJuZXNzICYmIChjYWNoZS5oYXJuZXNzLmFsaWFzZXMgfHwge30pW3Byb3BlcnR5XSB8fCBwcm9wZXJ0eSxcbiAgICAgICAgLy8gaW4gY2FzZSBpdCdzIGFuIGFsaWFzLCBsaWtlIFwicm90YXRlXCIgZm9yIFwicm90YXRpb25cIi5cbiAgICBzZXR0ZXIgPSBQbHVnaW4gPyBmdW5jdGlvbiAodmFsdWUpIHtcbiAgICAgIHZhciBwID0gbmV3IFBsdWdpbigpO1xuICAgICAgX3F1aWNrVHdlZW4uX3B0ID0gMDtcbiAgICAgIHAuaW5pdCh0YXJnZXQsIHVuaXQgPyB2YWx1ZSArIHVuaXQgOiB2YWx1ZSwgX3F1aWNrVHdlZW4sIDAsIFt0YXJnZXRdKTtcbiAgICAgIHAucmVuZGVyKDEsIHApO1xuICAgICAgX3F1aWNrVHdlZW4uX3B0ICYmIF9yZW5kZXJQcm9wVHdlZW5zKDEsIF9xdWlja1R3ZWVuKTtcbiAgICB9IDogY2FjaGUuc2V0KHRhcmdldCwgcCk7XG5cbiAgICByZXR1cm4gUGx1Z2luID8gc2V0dGVyIDogZnVuY3Rpb24gKHZhbHVlKSB7XG4gICAgICByZXR1cm4gc2V0dGVyKHRhcmdldCwgcCwgdW5pdCA/IHZhbHVlICsgdW5pdCA6IHZhbHVlLCBjYWNoZSwgMSk7XG4gICAgfTtcbiAgfSxcbiAgcXVpY2tUbzogZnVuY3Rpb24gcXVpY2tUbyh0YXJnZXQsIHByb3BlcnR5LCB2YXJzKSB7XG4gICAgdmFyIF9zZXREZWZhdWx0czI7XG5cbiAgICB2YXIgdHdlZW4gPSBnc2FwLnRvKHRhcmdldCwgX3NldERlZmF1bHRzKChfc2V0RGVmYXVsdHMyID0ge30sIF9zZXREZWZhdWx0czJbcHJvcGVydHldID0gXCIrPTAuMVwiLCBfc2V0RGVmYXVsdHMyLnBhdXNlZCA9IHRydWUsIF9zZXREZWZhdWx0czIuc3RhZ2dlciA9IDAsIF9zZXREZWZhdWx0czIpLCB2YXJzIHx8IHt9KSksXG4gICAgICAgIGZ1bmMgPSBmdW5jdGlvbiBmdW5jKHZhbHVlLCBzdGFydCwgc3RhcnRJc1JlbGF0aXZlKSB7XG4gICAgICByZXR1cm4gdHdlZW4ucmVzZXRUbyhwcm9wZXJ0eSwgdmFsdWUsIHN0YXJ0LCBzdGFydElzUmVsYXRpdmUpO1xuICAgIH07XG5cbiAgICBmdW5jLnR3ZWVuID0gdHdlZW47XG4gICAgcmV0dXJuIGZ1bmM7XG4gIH0sXG4gIGlzVHdlZW5pbmc6IGZ1bmN0aW9uIGlzVHdlZW5pbmcodGFyZ2V0cykge1xuICAgIHJldHVybiBfZ2xvYmFsVGltZWxpbmUuZ2V0VHdlZW5zT2YodGFyZ2V0cywgdHJ1ZSkubGVuZ3RoID4gMDtcbiAgfSxcbiAgZGVmYXVsdHM6IGZ1bmN0aW9uIGRlZmF1bHRzKHZhbHVlKSB7XG4gICAgdmFsdWUgJiYgdmFsdWUuZWFzZSAmJiAodmFsdWUuZWFzZSA9IF9wYXJzZUVhc2UodmFsdWUuZWFzZSwgX2RlZmF1bHRzLmVhc2UpKTtcbiAgICByZXR1cm4gX21lcmdlRGVlcChfZGVmYXVsdHMsIHZhbHVlIHx8IHt9KTtcbiAgfSxcbiAgY29uZmlnOiBmdW5jdGlvbiBjb25maWcodmFsdWUpIHtcbiAgICByZXR1cm4gX21lcmdlRGVlcChfY29uZmlnLCB2YWx1ZSB8fCB7fSk7XG4gIH0sXG4gIHJlZ2lzdGVyRWZmZWN0OiBmdW5jdGlvbiByZWdpc3RlckVmZmVjdChfcmVmMykge1xuICAgIHZhciBuYW1lID0gX3JlZjMubmFtZSxcbiAgICAgICAgZWZmZWN0ID0gX3JlZjMuZWZmZWN0LFxuICAgICAgICBwbHVnaW5zID0gX3JlZjMucGx1Z2lucyxcbiAgICAgICAgZGVmYXVsdHMgPSBfcmVmMy5kZWZhdWx0cyxcbiAgICAgICAgZXh0ZW5kVGltZWxpbmUgPSBfcmVmMy5leHRlbmRUaW1lbGluZTtcbiAgICAocGx1Z2lucyB8fCBcIlwiKS5zcGxpdChcIixcIikuZm9yRWFjaChmdW5jdGlvbiAocGx1Z2luTmFtZSkge1xuICAgICAgcmV0dXJuIHBsdWdpbk5hbWUgJiYgIV9wbHVnaW5zW3BsdWdpbk5hbWVdICYmICFfZ2xvYmFsc1twbHVnaW5OYW1lXSAmJiBfd2FybihuYW1lICsgXCIgZWZmZWN0IHJlcXVpcmVzIFwiICsgcGx1Z2luTmFtZSArIFwiIHBsdWdpbi5cIik7XG4gICAgfSk7XG5cbiAgICBfZWZmZWN0c1tuYW1lXSA9IGZ1bmN0aW9uICh0YXJnZXRzLCB2YXJzLCB0bCkge1xuICAgICAgcmV0dXJuIGVmZmVjdCh0b0FycmF5KHRhcmdldHMpLCBfc2V0RGVmYXVsdHModmFycyB8fCB7fSwgZGVmYXVsdHMpLCB0bCk7XG4gICAgfTtcblxuICAgIGlmIChleHRlbmRUaW1lbGluZSkge1xuICAgICAgVGltZWxpbmUucHJvdG90eXBlW25hbWVdID0gZnVuY3Rpb24gKHRhcmdldHMsIHZhcnMsIHBvc2l0aW9uKSB7XG4gICAgICAgIHJldHVybiB0aGlzLmFkZChfZWZmZWN0c1tuYW1lXSh0YXJnZXRzLCBfaXNPYmplY3QodmFycykgPyB2YXJzIDogKHBvc2l0aW9uID0gdmFycykgJiYge30sIHRoaXMpLCBwb3NpdGlvbik7XG4gICAgICB9O1xuICAgIH1cbiAgfSxcbiAgcmVnaXN0ZXJFYXNlOiBmdW5jdGlvbiByZWdpc3RlckVhc2UobmFtZSwgZWFzZSkge1xuICAgIF9lYXNlTWFwW25hbWVdID0gX3BhcnNlRWFzZShlYXNlKTtcbiAgfSxcbiAgcGFyc2VFYXNlOiBmdW5jdGlvbiBwYXJzZUVhc2UoZWFzZSwgZGVmYXVsdEVhc2UpIHtcbiAgICByZXR1cm4gYXJndW1lbnRzLmxlbmd0aCA/IF9wYXJzZUVhc2UoZWFzZSwgZGVmYXVsdEVhc2UpIDogX2Vhc2VNYXA7XG4gIH0sXG4gIGdldEJ5SWQ6IGZ1bmN0aW9uIGdldEJ5SWQoaWQpIHtcbiAgICByZXR1cm4gX2dsb2JhbFRpbWVsaW5lLmdldEJ5SWQoaWQpO1xuICB9LFxuICBleHBvcnRSb290OiBmdW5jdGlvbiBleHBvcnRSb290KHZhcnMsIGluY2x1ZGVEZWxheWVkQ2FsbHMpIHtcbiAgICBpZiAodmFycyA9PT0gdm9pZCAwKSB7XG4gICAgICB2YXJzID0ge307XG4gICAgfVxuXG4gICAgdmFyIHRsID0gbmV3IFRpbWVsaW5lKHZhcnMpLFxuICAgICAgICBjaGlsZCxcbiAgICAgICAgbmV4dDtcbiAgICB0bC5zbW9vdGhDaGlsZFRpbWluZyA9IF9pc05vdEZhbHNlKHZhcnMuc21vb3RoQ2hpbGRUaW1pbmcpO1xuXG4gICAgX2dsb2JhbFRpbWVsaW5lLnJlbW92ZSh0bCk7XG5cbiAgICB0bC5fZHAgPSAwOyAvL290aGVyd2lzZSBpdCdsbCBnZXQgcmUtYWN0aXZhdGVkIHdoZW4gYWRkaW5nIGNoaWxkcmVuIGFuZCBiZSByZS1pbnRyb2R1Y2VkIGludG8gX2dsb2JhbFRpbWVsaW5lJ3MgbGlua2VkIGxpc3QgKHRoZW4gYWRkZWQgdG8gaXRzZWxmKS5cblxuICAgIHRsLl90aW1lID0gdGwuX3RUaW1lID0gX2dsb2JhbFRpbWVsaW5lLl90aW1lO1xuICAgIGNoaWxkID0gX2dsb2JhbFRpbWVsaW5lLl9maXJzdDtcblxuICAgIHdoaWxlIChjaGlsZCkge1xuICAgICAgbmV4dCA9IGNoaWxkLl9uZXh0O1xuXG4gICAgICBpZiAoaW5jbHVkZURlbGF5ZWRDYWxscyB8fCAhKCFjaGlsZC5fZHVyICYmIGNoaWxkIGluc3RhbmNlb2YgVHdlZW4gJiYgY2hpbGQudmFycy5vbkNvbXBsZXRlID09PSBjaGlsZC5fdGFyZ2V0c1swXSkpIHtcbiAgICAgICAgX2FkZFRvVGltZWxpbmUodGwsIGNoaWxkLCBjaGlsZC5fc3RhcnQgLSBjaGlsZC5fZGVsYXkpO1xuICAgICAgfVxuXG4gICAgICBjaGlsZCA9IG5leHQ7XG4gICAgfVxuXG4gICAgX2FkZFRvVGltZWxpbmUoX2dsb2JhbFRpbWVsaW5lLCB0bCwgMCk7XG5cbiAgICByZXR1cm4gdGw7XG4gIH0sXG4gIGNvbnRleHQ6IGZ1bmN0aW9uIGNvbnRleHQoZnVuYywgc2NvcGUpIHtcbiAgICByZXR1cm4gZnVuYyA/IG5ldyBDb250ZXh0KGZ1bmMsIHNjb3BlKSA6IF9jb250ZXh0O1xuICB9LFxuICBtYXRjaE1lZGlhOiBmdW5jdGlvbiBtYXRjaE1lZGlhKHNjb3BlKSB7XG4gICAgcmV0dXJuIG5ldyBNYXRjaE1lZGlhKHNjb3BlKTtcbiAgfSxcbiAgbWF0Y2hNZWRpYVJlZnJlc2g6IGZ1bmN0aW9uIG1hdGNoTWVkaWFSZWZyZXNoKCkge1xuICAgIHJldHVybiBfbWVkaWEuZm9yRWFjaChmdW5jdGlvbiAoYykge1xuICAgICAgdmFyIGNvbmQgPSBjLmNvbmRpdGlvbnMsXG4gICAgICAgICAgZm91bmQsXG4gICAgICAgICAgcDtcblxuICAgICAgZm9yIChwIGluIGNvbmQpIHtcbiAgICAgICAgaWYgKGNvbmRbcF0pIHtcbiAgICAgICAgICBjb25kW3BdID0gZmFsc2U7XG4gICAgICAgICAgZm91bmQgPSAxO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGZvdW5kICYmIGMucmV2ZXJ0KCk7XG4gICAgfSkgfHwgX29uTWVkaWFDaGFuZ2UoKTtcbiAgfSxcbiAgYWRkRXZlbnRMaXN0ZW5lcjogZnVuY3Rpb24gYWRkRXZlbnRMaXN0ZW5lcih0eXBlLCBjYWxsYmFjaykge1xuICAgIHZhciBhID0gX2xpc3RlbmVyc1t0eXBlXSB8fCAoX2xpc3RlbmVyc1t0eXBlXSA9IFtdKTtcbiAgICB+YS5pbmRleE9mKGNhbGxiYWNrKSB8fCBhLnB1c2goY2FsbGJhY2spO1xuICB9LFxuICByZW1vdmVFdmVudExpc3RlbmVyOiBmdW5jdGlvbiByZW1vdmVFdmVudExpc3RlbmVyKHR5cGUsIGNhbGxiYWNrKSB7XG4gICAgdmFyIGEgPSBfbGlzdGVuZXJzW3R5cGVdLFxuICAgICAgICBpID0gYSAmJiBhLmluZGV4T2YoY2FsbGJhY2spO1xuICAgIGkgPj0gMCAmJiBhLnNwbGljZShpLCAxKTtcbiAgfSxcbiAgdXRpbHM6IHtcbiAgICB3cmFwOiB3cmFwLFxuICAgIHdyYXBZb3lvOiB3cmFwWW95byxcbiAgICBkaXN0cmlidXRlOiBkaXN0cmlidXRlLFxuICAgIHJhbmRvbTogcmFuZG9tLFxuICAgIHNuYXA6IHNuYXAsXG4gICAgbm9ybWFsaXplOiBub3JtYWxpemUsXG4gICAgZ2V0VW5pdDogZ2V0VW5pdCxcbiAgICBjbGFtcDogY2xhbXAsXG4gICAgc3BsaXRDb2xvcjogc3BsaXRDb2xvcixcbiAgICB0b0FycmF5OiB0b0FycmF5LFxuICAgIHNlbGVjdG9yOiBzZWxlY3RvcixcbiAgICBtYXBSYW5nZTogbWFwUmFuZ2UsXG4gICAgcGlwZTogcGlwZSxcbiAgICB1bml0aXplOiB1bml0aXplLFxuICAgIGludGVycG9sYXRlOiBpbnRlcnBvbGF0ZSxcbiAgICBzaHVmZmxlOiBzaHVmZmxlXG4gIH0sXG4gIGluc3RhbGw6IF9pbnN0YWxsLFxuICBlZmZlY3RzOiBfZWZmZWN0cyxcbiAgdGlja2VyOiBfdGlja2VyLFxuICB1cGRhdGVSb290OiBUaW1lbGluZS51cGRhdGVSb290LFxuICBwbHVnaW5zOiBfcGx1Z2lucyxcbiAgZ2xvYmFsVGltZWxpbmU6IF9nbG9iYWxUaW1lbGluZSxcbiAgY29yZToge1xuICAgIFByb3BUd2VlbjogUHJvcFR3ZWVuLFxuICAgIGdsb2JhbHM6IF9hZGRHbG9iYWwsXG4gICAgVHdlZW46IFR3ZWVuLFxuICAgIFRpbWVsaW5lOiBUaW1lbGluZSxcbiAgICBBbmltYXRpb246IEFuaW1hdGlvbixcbiAgICBnZXRDYWNoZTogX2dldENhY2hlLFxuICAgIF9yZW1vdmVMaW5rZWRMaXN0SXRlbTogX3JlbW92ZUxpbmtlZExpc3RJdGVtLFxuICAgIHJldmVydGluZzogZnVuY3Rpb24gcmV2ZXJ0aW5nKCkge1xuICAgICAgcmV0dXJuIF9yZXZlcnRpbmc7XG4gICAgfSxcbiAgICBjb250ZXh0OiBmdW5jdGlvbiBjb250ZXh0KHRvQWRkKSB7XG4gICAgICBpZiAodG9BZGQgJiYgX2NvbnRleHQpIHtcbiAgICAgICAgX2NvbnRleHQuZGF0YS5wdXNoKHRvQWRkKTtcblxuICAgICAgICB0b0FkZC5fY3R4ID0gX2NvbnRleHQ7XG4gICAgICB9XG5cbiAgICAgIHJldHVybiBfY29udGV4dDtcbiAgICB9LFxuICAgIHN1cHByZXNzT3ZlcndyaXRlczogZnVuY3Rpb24gc3VwcHJlc3NPdmVyd3JpdGVzKHZhbHVlKSB7XG4gICAgICByZXR1cm4gX3N1cHByZXNzT3ZlcndyaXRlcyA9IHZhbHVlO1xuICAgIH1cbiAgfVxufTtcblxuX2ZvckVhY2hOYW1lKFwidG8sZnJvbSxmcm9tVG8sZGVsYXllZENhbGwsc2V0LGtpbGxUd2VlbnNPZlwiLCBmdW5jdGlvbiAobmFtZSkge1xuICByZXR1cm4gX2dzYXBbbmFtZV0gPSBUd2VlbltuYW1lXTtcbn0pO1xuXG5fdGlja2VyLmFkZChUaW1lbGluZS51cGRhdGVSb290KTtcblxuX3F1aWNrVHdlZW4gPSBfZ3NhcC50byh7fSwge1xuICBkdXJhdGlvbjogMFxufSk7IC8vIC0tLS0gRVhUUkEgUExVR0lOUyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuXG52YXIgX2dldFBsdWdpblByb3BUd2VlbiA9IGZ1bmN0aW9uIF9nZXRQbHVnaW5Qcm9wVHdlZW4ocGx1Z2luLCBwcm9wKSB7XG4gIHZhciBwdCA9IHBsdWdpbi5fcHQ7XG5cbiAgd2hpbGUgKHB0ICYmIHB0LnAgIT09IHByb3AgJiYgcHQub3AgIT09IHByb3AgJiYgcHQuZnAgIT09IHByb3ApIHtcbiAgICBwdCA9IHB0Ll9uZXh0O1xuICB9XG5cbiAgcmV0dXJuIHB0O1xufSxcbiAgICBfYWRkTW9kaWZpZXJzID0gZnVuY3Rpb24gX2FkZE1vZGlmaWVycyh0d2VlbiwgbW9kaWZpZXJzKSB7XG4gIHZhciB0YXJnZXRzID0gdHdlZW4uX3RhcmdldHMsXG4gICAgICBwLFxuICAgICAgaSxcbiAgICAgIHB0O1xuXG4gIGZvciAocCBpbiBtb2RpZmllcnMpIHtcbiAgICBpID0gdGFyZ2V0cy5sZW5ndGg7XG5cbiAgICB3aGlsZSAoaS0tKSB7XG4gICAgICBwdCA9IHR3ZWVuLl9wdExvb2t1cFtpXVtwXTtcblxuICAgICAgaWYgKHB0ICYmIChwdCA9IHB0LmQpKSB7XG4gICAgICAgIGlmIChwdC5fcHQpIHtcbiAgICAgICAgICAvLyBpcyBhIHBsdWdpblxuICAgICAgICAgIHB0ID0gX2dldFBsdWdpblByb3BUd2VlbihwdCwgcCk7XG4gICAgICAgIH1cblxuICAgICAgICBwdCAmJiBwdC5tb2RpZmllciAmJiBwdC5tb2RpZmllcihtb2RpZmllcnNbcF0sIHR3ZWVuLCB0YXJnZXRzW2ldLCBwKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn0sXG4gICAgX2J1aWxkTW9kaWZpZXJQbHVnaW4gPSBmdW5jdGlvbiBfYnVpbGRNb2RpZmllclBsdWdpbihuYW1lLCBtb2RpZmllcikge1xuICByZXR1cm4ge1xuICAgIG5hbWU6IG5hbWUsXG4gICAgaGVhZGxlc3M6IDEsXG4gICAgcmF3VmFyczogMSxcbiAgICAvL2Rvbid0IHByZS1wcm9jZXNzIGZ1bmN0aW9uLWJhc2VkIHZhbHVlcyBvciBcInJhbmRvbSgpXCIgc3RyaW5ncy5cbiAgICBpbml0OiBmdW5jdGlvbiBpbml0KHRhcmdldCwgdmFycywgdHdlZW4pIHtcbiAgICAgIHR3ZWVuLl9vbkluaXQgPSBmdW5jdGlvbiAodHdlZW4pIHtcbiAgICAgICAgdmFyIHRlbXAsIHA7XG5cbiAgICAgICAgaWYgKF9pc1N0cmluZyh2YXJzKSkge1xuICAgICAgICAgIHRlbXAgPSB7fTtcblxuICAgICAgICAgIF9mb3JFYWNoTmFtZSh2YXJzLCBmdW5jdGlvbiAobmFtZSkge1xuICAgICAgICAgICAgcmV0dXJuIHRlbXBbbmFtZV0gPSAxO1xuICAgICAgICAgIH0pOyAvL2lmIHRoZSB1c2VyIHBhc3NlcyBpbiBhIGNvbW1hLWRlbGltaXRlZCBsaXN0IG9mIHByb3BlcnR5IG5hbWVzIHRvIHJvdW5kUHJvcHMsIGxpa2UgXCJ4LHlcIiwgd2Ugcm91bmQgdG8gd2hvbGUgbnVtYmVycy5cblxuXG4gICAgICAgICAgdmFycyA9IHRlbXA7XG4gICAgICAgIH1cblxuICAgICAgICBpZiAobW9kaWZpZXIpIHtcbiAgICAgICAgICB0ZW1wID0ge307XG5cbiAgICAgICAgICBmb3IgKHAgaW4gdmFycykge1xuICAgICAgICAgICAgdGVtcFtwXSA9IG1vZGlmaWVyKHZhcnNbcF0pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIHZhcnMgPSB0ZW1wO1xuICAgICAgICB9XG5cbiAgICAgICAgX2FkZE1vZGlmaWVycyh0d2VlbiwgdmFycyk7XG4gICAgICB9O1xuICAgIH1cbiAgfTtcbn07IC8vcmVnaXN0ZXIgY29yZSBwbHVnaW5zXG5cblxuZXhwb3J0IHZhciBnc2FwID0gX2dzYXAucmVnaXN0ZXJQbHVnaW4oe1xuICBuYW1lOiBcImF0dHJcIixcbiAgaW5pdDogZnVuY3Rpb24gaW5pdCh0YXJnZXQsIHZhcnMsIHR3ZWVuLCBpbmRleCwgdGFyZ2V0cykge1xuICAgIHZhciBwLCBwdCwgdjtcbiAgICB0aGlzLnR3ZWVuID0gdHdlZW47XG5cbiAgICBmb3IgKHAgaW4gdmFycykge1xuICAgICAgdiA9IHRhcmdldC5nZXRBdHRyaWJ1dGUocCkgfHwgXCJcIjtcbiAgICAgIHB0ID0gdGhpcy5hZGQodGFyZ2V0LCBcInNldEF0dHJpYnV0ZVwiLCAodiB8fCAwKSArIFwiXCIsIHZhcnNbcF0sIGluZGV4LCB0YXJnZXRzLCAwLCAwLCBwKTtcbiAgICAgIHB0Lm9wID0gcDtcbiAgICAgIHB0LmIgPSB2OyAvLyByZWNvcmQgdGhlIGJlZ2lubmluZyB2YWx1ZSBzbyB3ZSBjYW4gcmV2ZXJ0KClcblxuICAgICAgdGhpcy5fcHJvcHMucHVzaChwKTtcbiAgICB9XG4gIH0sXG4gIHJlbmRlcjogZnVuY3Rpb24gcmVuZGVyKHJhdGlvLCBkYXRhKSB7XG4gICAgdmFyIHB0ID0gZGF0YS5fcHQ7XG5cbiAgICB3aGlsZSAocHQpIHtcbiAgICAgIF9yZXZlcnRpbmcgPyBwdC5zZXQocHQudCwgcHQucCwgcHQuYiwgcHQpIDogcHQucihyYXRpbywgcHQuZCk7IC8vIGlmIHJldmVydGluZywgZ28gYmFjayB0byB0aGUgb3JpZ2luYWwgKHB0LmIpXG5cbiAgICAgIHB0ID0gcHQuX25leHQ7XG4gICAgfVxuICB9XG59LCB7XG4gIG5hbWU6IFwiZW5kQXJyYXlcIixcbiAgaGVhZGxlc3M6IDEsXG4gIGluaXQ6IGZ1bmN0aW9uIGluaXQodGFyZ2V0LCB2YWx1ZSkge1xuICAgIHZhciBpID0gdmFsdWUubGVuZ3RoO1xuXG4gICAgd2hpbGUgKGktLSkge1xuICAgICAgdGhpcy5hZGQodGFyZ2V0LCBpLCB0YXJnZXRbaV0gfHwgMCwgdmFsdWVbaV0sIDAsIDAsIDAsIDAsIDAsIDEpO1xuICAgIH1cbiAgfVxufSwgX2J1aWxkTW9kaWZpZXJQbHVnaW4oXCJyb3VuZFByb3BzXCIsIF9yb3VuZE1vZGlmaWVyKSwgX2J1aWxkTW9kaWZpZXJQbHVnaW4oXCJtb2RpZmllcnNcIiksIF9idWlsZE1vZGlmaWVyUGx1Z2luKFwic25hcFwiLCBzbmFwKSkgfHwgX2dzYXA7IC8vdG8gcHJldmVudCB0aGUgY29yZSBwbHVnaW5zIGZyb20gYmVpbmcgZHJvcHBlZCB2aWEgYWdncmVzc2l2ZSB0cmVlIHNoYWtpbmcsIHdlIG11c3QgaW5jbHVkZSB0aGVtIGluIHRoZSB2YXJpYWJsZSBkZWNsYXJhdGlvbiBpbiB0aGlzIHdheS5cblxuVHdlZW4udmVyc2lvbiA9IFRpbWVsaW5lLnZlcnNpb24gPSBnc2FwLnZlcnNpb24gPSBcIjMuMTUuMVwiO1xuX2NvcmVSZWFkeSA9IDE7XG5fd2luZG93RXhpc3RzKCkgJiYgX3dha2UoKTtcbnZhciBQb3dlcjAgPSBfZWFzZU1hcC5Qb3dlcjAsXG4gICAgUG93ZXIxID0gX2Vhc2VNYXAuUG93ZXIxLFxuICAgIFBvd2VyMiA9IF9lYXNlTWFwLlBvd2VyMixcbiAgICBQb3dlcjMgPSBfZWFzZU1hcC5Qb3dlcjMsXG4gICAgUG93ZXI0ID0gX2Vhc2VNYXAuUG93ZXI0LFxuICAgIExpbmVhciA9IF9lYXNlTWFwLkxpbmVhcixcbiAgICBRdWFkID0gX2Vhc2VNYXAuUXVhZCxcbiAgICBDdWJpYyA9IF9lYXNlTWFwLkN1YmljLFxuICAgIFF1YXJ0ID0gX2Vhc2VNYXAuUXVhcnQsXG4gICAgUXVpbnQgPSBfZWFzZU1hcC5RdWludCxcbiAgICBTdHJvbmcgPSBfZWFzZU1hcC5TdHJvbmcsXG4gICAgRWxhc3RpYyA9IF9lYXNlTWFwLkVsYXN0aWMsXG4gICAgQmFjayA9IF9lYXNlTWFwLkJhY2ssXG4gICAgU3RlcHBlZEVhc2UgPSBfZWFzZU1hcC5TdGVwcGVkRWFzZSxcbiAgICBCb3VuY2UgPSBfZWFzZU1hcC5Cb3VuY2UsXG4gICAgU2luZSA9IF9lYXNlTWFwLlNpbmUsXG4gICAgRXhwbyA9IF9lYXNlTWFwLkV4cG8sXG4gICAgQ2lyYyA9IF9lYXNlTWFwLkNpcmM7XG5leHBvcnQgeyBQb3dlcjAsIFBvd2VyMSwgUG93ZXIyLCBQb3dlcjMsIFBvd2VyNCwgTGluZWFyLCBRdWFkLCBDdWJpYywgUXVhcnQsIFF1aW50LCBTdHJvbmcsIEVsYXN0aWMsIEJhY2ssIFN0ZXBwZWRFYXNlLCBCb3VuY2UsIFNpbmUsIEV4cG8sIENpcmMgfTtcbmV4cG9ydCB7IFR3ZWVuIGFzIFR3ZWVuTWF4LCBUd2VlbiBhcyBUd2VlbkxpdGUsIFRpbWVsaW5lIGFzIFRpbWVsaW5lTWF4LCBUaW1lbGluZSBhcyBUaW1lbGluZUxpdGUsIGdzYXAgYXMgZGVmYXVsdCwgd3JhcCwgd3JhcFlveW8sIGRpc3RyaWJ1dGUsIHJhbmRvbSwgc25hcCwgbm9ybWFsaXplLCBnZXRVbml0LCBjbGFtcCwgc3BsaXRDb2xvciwgdG9BcnJheSwgc2VsZWN0b3IsIG1hcFJhbmdlLCBwaXBlLCB1bml0aXplLCBpbnRlcnBvbGF0ZSwgc2h1ZmZsZSB9OyAvL2V4cG9ydCBzb21lIGludGVybmFsIG1ldGhvZHMvb3JvamVjdHMgZm9yIHVzZSBpbiBDU1NQbHVnaW4gc28gdGhhdCB3ZSBjYW4gZXh0ZXJuYWxpemUgdGhhdCBmaWxlIGFuZCBhbGxvdyBjdXN0b20gYnVpbGRzIHRoYXQgZXhjbHVkZSBpdC5cblxuZXhwb3J0IHsgX2dldFByb3BlcnR5LCBfbnVtRXhwLCBfbnVtV2l0aFVuaXRFeHAsIF9pc1N0cmluZywgX2lzVW5kZWZpbmVkLCBfcmVuZGVyQ29tcGxleFN0cmluZywgX3JlbEV4cCwgX3NldERlZmF1bHRzLCBfcmVtb3ZlTGlua2VkTGlzdEl0ZW0sIF9mb3JFYWNoTmFtZSwgX3NvcnRQcm9wVHdlZW5zQnlQcmlvcml0eSwgX2NvbG9yU3RyaW5nRmlsdGVyLCBfcmVwbGFjZVJhbmRvbSwgX2NoZWNrUGx1Z2luLCBfcGx1Z2lucywgX3RpY2tlciwgX2NvbmZpZywgX3JvdW5kTW9kaWZpZXIsIF9yb3VuZCwgX21pc3NpbmdQbHVnaW4sIF9nZXRTZXR0ZXIsIF9nZXRDYWNoZSwgX2NvbG9yRXhwLCBfcGFyc2VSZWxhdGl2ZSB9OyIsICIvKiFcbiAqIENTU1BsdWdpbiAzLjE1LjFcbiAqIGh0dHBzOi8vZ3NhcC5jb21cbiAqXG4gKiBDb3B5cmlnaHQgMjAwOC0yMDI2LCBHcmVlblNvY2suIEFsbCByaWdodHMgcmVzZXJ2ZWQuXG4gKiBTdWJqZWN0IHRvIHRoZSB0ZXJtcyBhdCBodHRwczovL2dzYXAuY29tL3N0YW5kYXJkLWxpY2Vuc2VcbiAqIEBhdXRob3I6IEphY2sgRG95bGUsIGphY2tAZ3JlZW5zb2NrLmNvbVxuKi9cblxuLyogZXNsaW50LWRpc2FibGUgKi9cbmltcG9ydCB7IGdzYXAsIF9nZXRQcm9wZXJ0eSwgX251bUV4cCwgX251bVdpdGhVbml0RXhwLCBnZXRVbml0LCBfaXNTdHJpbmcsIF9pc1VuZGVmaW5lZCwgX3JlbmRlckNvbXBsZXhTdHJpbmcsIF9yZWxFeHAsIF9mb3JFYWNoTmFtZSwgX3NvcnRQcm9wVHdlZW5zQnlQcmlvcml0eSwgX2NvbG9yU3RyaW5nRmlsdGVyLCBfY2hlY2tQbHVnaW4sIF9yZXBsYWNlUmFuZG9tLCBfcGx1Z2lucywgR1NDYWNoZSwgUHJvcFR3ZWVuLCBfY29uZmlnLCBfdGlja2VyLCBfcm91bmQsIF9taXNzaW5nUGx1Z2luLCBfZ2V0U2V0dGVyLCBfZ2V0Q2FjaGUsIF9jb2xvckV4cCwgX3BhcnNlUmVsYXRpdmUsIF9zZXREZWZhdWx0cywgX3JlbW92ZUxpbmtlZExpc3RJdGVtIC8vZm9yIHRoZSBjb21tZW50ZWQtb3V0IGNsYXNzTmFtZSBmZWF0dXJlLlxufSBmcm9tIFwiLi9nc2FwLWNvcmUuanNcIjtcblxudmFyIF93aW4sXG4gICAgX2RvYyxcbiAgICBfZG9jRWxlbWVudCxcbiAgICBfcGx1Z2luSW5pdHRlZCxcbiAgICBfdGVtcERpdixcbiAgICBfdGVtcERpdlN0eWxlcixcbiAgICBfcmVjZW50U2V0dGVyUGx1Z2luLFxuICAgIF9yZXZlcnRpbmcsXG4gICAgX3dpbmRvd0V4aXN0cyA9IGZ1bmN0aW9uIF93aW5kb3dFeGlzdHMoKSB7XG4gIHJldHVybiB0eXBlb2Ygd2luZG93ICE9PSBcInVuZGVmaW5lZFwiO1xufSxcbiAgICBfdHJhbnNmb3JtUHJvcHMgPSB7fSxcbiAgICBfUkFEMkRFRyA9IDE4MCAvIE1hdGguUEksXG4gICAgX0RFRzJSQUQgPSBNYXRoLlBJIC8gMTgwLFxuICAgIF9hdGFuMiA9IE1hdGguYXRhbjIsXG4gICAgX2JpZ051bSA9IDFlOCxcbiAgICBfY2Fwc0V4cCA9IC8oW0EtWl0pL2csXG4gICAgX2hvcml6b250YWxFeHAgPSAvKGxlZnR8cmlnaHR8d2lkdGh8bWFyZ2lufHBhZGRpbmd8eCkvaSxcbiAgICBfY29tcGxleEV4cCA9IC9bXFxzLFxcKF1cXFMvLFxuICAgIF9wcm9wZXJ0eUFsaWFzZXMgPSB7XG4gIGF1dG9BbHBoYTogXCJvcGFjaXR5LHZpc2liaWxpdHlcIixcbiAgc2NhbGU6IFwic2NhbGVYLHNjYWxlWVwiLFxuICBhbHBoYTogXCJvcGFjaXR5XCJcbn0sXG4gICAgX3JlbmRlckNTU1Byb3AgPSBmdW5jdGlvbiBfcmVuZGVyQ1NTUHJvcChyYXRpbywgZGF0YSkge1xuICByZXR1cm4gZGF0YS5zZXQoZGF0YS50LCBkYXRhLnAsIE1hdGgucm91bmQoKGRhdGEucyArIGRhdGEuYyAqIHJhdGlvKSAqIDEwMDAwKSAvIDEwMDAwICsgZGF0YS51LCBkYXRhKTtcbn0sXG4gICAgX3JlbmRlclByb3BXaXRoRW5kID0gZnVuY3Rpb24gX3JlbmRlclByb3BXaXRoRW5kKHJhdGlvLCBkYXRhKSB7XG4gIHJldHVybiBkYXRhLnNldChkYXRhLnQsIGRhdGEucCwgcmF0aW8gPT09IDEgPyBkYXRhLmUgOiBNYXRoLnJvdW5kKChkYXRhLnMgKyBkYXRhLmMgKiByYXRpbykgKiAxMDAwMCkgLyAxMDAwMCArIGRhdGEudSwgZGF0YSk7XG59LFxuICAgIF9yZW5kZXJDU1NQcm9wV2l0aEJlZ2lubmluZyA9IGZ1bmN0aW9uIF9yZW5kZXJDU1NQcm9wV2l0aEJlZ2lubmluZyhyYXRpbywgZGF0YSkge1xuICByZXR1cm4gZGF0YS5zZXQoZGF0YS50LCBkYXRhLnAsIHJhdGlvID8gTWF0aC5yb3VuZCgoZGF0YS5zICsgZGF0YS5jICogcmF0aW8pICogMTAwMDApIC8gMTAwMDAgKyBkYXRhLnUgOiBkYXRhLmIsIGRhdGEpO1xufSxcbiAgICAvL2lmIHVuaXRzIGNoYW5nZSwgd2UgbmVlZCBhIHdheSB0byByZW5kZXIgdGhlIG9yaWdpbmFsIHVuaXQvdmFsdWUgd2hlbiB0aGUgdHdlZW4gZ29lcyBhbGwgdGhlIHdheSBiYWNrIHRvIHRoZSBiZWdpbm5pbmcgKHJhdGlvOjApXG5fcmVuZGVyQ1NTUHJvcFdpdGhCZWdpbm5pbmdBbmRFbmQgPSBmdW5jdGlvbiBfcmVuZGVyQ1NTUHJvcFdpdGhCZWdpbm5pbmdBbmRFbmQocmF0aW8sIGRhdGEpIHtcbiAgcmV0dXJuIGRhdGEuc2V0KGRhdGEudCwgZGF0YS5wLCByYXRpbyA9PT0gMSA/IGRhdGEuZSA6IHJhdGlvID8gTWF0aC5yb3VuZCgoZGF0YS5zICsgZGF0YS5jICogcmF0aW8pICogMTAwMDApIC8gMTAwMDAgKyBkYXRhLnUgOiBkYXRhLmIsIGRhdGEpO1xufSxcbiAgICAvL2lmIHVuaXRzIGNoYW5nZSwgd2UgbmVlZCBhIHdheSB0byByZW5kZXIgdGhlIG9yaWdpbmFsIHVuaXQvdmFsdWUgd2hlbiB0aGUgdHdlZW4gZ29lcyBhbGwgdGhlIHdheSBiYWNrIHRvIHRoZSBiZWdpbm5pbmcgKHJhdGlvOjApXG5fcmVuZGVyUm91bmRlZENTU1Byb3AgPSBmdW5jdGlvbiBfcmVuZGVyUm91bmRlZENTU1Byb3AocmF0aW8sIGRhdGEpIHtcbiAgdmFyIHZhbHVlID0gZGF0YS5zICsgZGF0YS5jICogcmF0aW87XG4gIGRhdGEuc2V0KGRhdGEudCwgZGF0YS5wLCB+fih2YWx1ZSArICh2YWx1ZSA8IDAgPyAtLjUgOiAuNSkpICsgZGF0YS51LCBkYXRhKTtcbn0sXG4gICAgX3JlbmRlck5vblR3ZWVuaW5nVmFsdWUgPSBmdW5jdGlvbiBfcmVuZGVyTm9uVHdlZW5pbmdWYWx1ZShyYXRpbywgZGF0YSkge1xuICByZXR1cm4gZGF0YS5zZXQoZGF0YS50LCBkYXRhLnAsIHJhdGlvID8gZGF0YS5lIDogZGF0YS5iLCBkYXRhKTtcbn0sXG4gICAgX3JlbmRlck5vblR3ZWVuaW5nVmFsdWVPbmx5QXRFbmQgPSBmdW5jdGlvbiBfcmVuZGVyTm9uVHdlZW5pbmdWYWx1ZU9ubHlBdEVuZChyYXRpbywgZGF0YSkge1xuICByZXR1cm4gZGF0YS5zZXQoZGF0YS50LCBkYXRhLnAsIHJhdGlvICE9PSAxID8gZGF0YS5iIDogZGF0YS5lLCBkYXRhKTtcbn0sXG4gICAgX3NldHRlckNTU1N0eWxlID0gZnVuY3Rpb24gX3NldHRlckNTU1N0eWxlKHRhcmdldCwgcHJvcGVydHksIHZhbHVlKSB7XG4gIHJldHVybiB0YXJnZXQuc3R5bGVbcHJvcGVydHldID0gdmFsdWU7XG59LFxuICAgIF9zZXR0ZXJDU1NQcm9wID0gZnVuY3Rpb24gX3NldHRlckNTU1Byb3AodGFyZ2V0LCBwcm9wZXJ0eSwgdmFsdWUpIHtcbiAgcmV0dXJuIHRhcmdldC5zdHlsZS5zZXRQcm9wZXJ0eShwcm9wZXJ0eSwgdmFsdWUpO1xufSxcbiAgICBfc2V0dGVyVHJhbnNmb3JtID0gZnVuY3Rpb24gX3NldHRlclRyYW5zZm9ybSh0YXJnZXQsIHByb3BlcnR5LCB2YWx1ZSkge1xuICByZXR1cm4gdGFyZ2V0Ll9nc2FwW3Byb3BlcnR5XSA9IHZhbHVlO1xufSxcbiAgICBfc2V0dGVyU2NhbGUgPSBmdW5jdGlvbiBfc2V0dGVyU2NhbGUodGFyZ2V0LCBwcm9wZXJ0eSwgdmFsdWUpIHtcbiAgcmV0dXJuIHRhcmdldC5fZ3NhcC5zY2FsZVggPSB0YXJnZXQuX2dzYXAuc2NhbGVZID0gdmFsdWU7XG59LFxuICAgIF9zZXR0ZXJTY2FsZVdpdGhSZW5kZXIgPSBmdW5jdGlvbiBfc2V0dGVyU2NhbGVXaXRoUmVuZGVyKHRhcmdldCwgcHJvcGVydHksIHZhbHVlLCBkYXRhLCByYXRpbykge1xuICB2YXIgY2FjaGUgPSB0YXJnZXQuX2dzYXA7XG4gIGNhY2hlLnNjYWxlWCA9IGNhY2hlLnNjYWxlWSA9IHZhbHVlO1xuICBjYWNoZS5yZW5kZXJUcmFuc2Zvcm0ocmF0aW8sIGNhY2hlKTtcbn0sXG4gICAgX3NldHRlclRyYW5zZm9ybVdpdGhSZW5kZXIgPSBmdW5jdGlvbiBfc2V0dGVyVHJhbnNmb3JtV2l0aFJlbmRlcih0YXJnZXQsIHByb3BlcnR5LCB2YWx1ZSwgZGF0YSwgcmF0aW8pIHtcbiAgdmFyIGNhY2hlID0gdGFyZ2V0Ll9nc2FwO1xuICBjYWNoZVtwcm9wZXJ0eV0gPSB2YWx1ZTtcbiAgY2FjaGUucmVuZGVyVHJhbnNmb3JtKHJhdGlvLCBjYWNoZSk7XG59LFxuICAgIF90cmFuc2Zvcm1Qcm9wID0gXCJ0cmFuc2Zvcm1cIixcbiAgICBfdHJhbnNmb3JtT3JpZ2luUHJvcCA9IF90cmFuc2Zvcm1Qcm9wICsgXCJPcmlnaW5cIixcbiAgICBfc2F2ZVN0eWxlID0gZnVuY3Rpb24gX3NhdmVTdHlsZShwcm9wZXJ0eSwgaXNOb3RDU1MpIHtcbiAgdmFyIF90aGlzID0gdGhpcztcblxuICB2YXIgdGFyZ2V0ID0gdGhpcy50YXJnZXQsXG4gICAgICBzdHlsZSA9IHRhcmdldC5zdHlsZSxcbiAgICAgIGNhY2hlID0gdGFyZ2V0Ll9nc2FwO1xuXG4gIGlmIChwcm9wZXJ0eSBpbiBfdHJhbnNmb3JtUHJvcHMgJiYgc3R5bGUpIHtcbiAgICB0aGlzLnRmbSA9IHRoaXMudGZtIHx8IHt9O1xuXG4gICAgaWYgKHByb3BlcnR5ICE9PSBcInRyYW5zZm9ybVwiKSB7XG4gICAgICBwcm9wZXJ0eSA9IF9wcm9wZXJ0eUFsaWFzZXNbcHJvcGVydHldIHx8IHByb3BlcnR5O1xuICAgICAgfnByb3BlcnR5LmluZGV4T2YoXCIsXCIpID8gcHJvcGVydHkuc3BsaXQoXCIsXCIpLmZvckVhY2goZnVuY3Rpb24gKGEpIHtcbiAgICAgICAgcmV0dXJuIF90aGlzLnRmbVthXSA9IF9nZXQodGFyZ2V0LCBhKTtcbiAgICAgIH0pIDogdGhpcy50Zm1bcHJvcGVydHldID0gY2FjaGUueCA/IGNhY2hlW3Byb3BlcnR5XSA6IF9nZXQodGFyZ2V0LCBwcm9wZXJ0eSk7IC8vIG5vdGU6IHNjYWxlIHdvdWxkIG1hcCB0byBcInNjYWxlWCxzY2FsZVlcIiwgdGh1cyB3ZSBsb29wIGFuZCBhcHBseSB0aGVtIGJvdGguXG5cbiAgICAgIHByb3BlcnR5ID09PSBfdHJhbnNmb3JtT3JpZ2luUHJvcCAmJiAodGhpcy50Zm0uek9yaWdpbiA9IGNhY2hlLnpPcmlnaW4pO1xuICAgIH0gZWxzZSB7XG4gICAgICByZXR1cm4gX3Byb3BlcnR5QWxpYXNlcy50cmFuc2Zvcm0uc3BsaXQoXCIsXCIpLmZvckVhY2goZnVuY3Rpb24gKHApIHtcbiAgICAgICAgcmV0dXJuIF9zYXZlU3R5bGUuY2FsbChfdGhpcywgcCwgaXNOb3RDU1MpO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucHJvcHMuaW5kZXhPZihfdHJhbnNmb3JtUHJvcCkgPj0gMCkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChjYWNoZS5zdmcpIHtcbiAgICAgIHRoaXMuc3ZnbyA9IHRhcmdldC5nZXRBdHRyaWJ1dGUoXCJkYXRhLXN2Zy1vcmlnaW5cIik7XG4gICAgICB0aGlzLnByb3BzLnB1c2goX3RyYW5zZm9ybU9yaWdpblByb3AsIGlzTm90Q1NTLCBcIlwiKTtcbiAgICB9XG5cbiAgICBwcm9wZXJ0eSA9IF90cmFuc2Zvcm1Qcm9wO1xuICB9XG5cbiAgKHN0eWxlIHx8IGlzTm90Q1NTKSAmJiB0aGlzLnByb3BzLnB1c2gocHJvcGVydHksIGlzTm90Q1NTLCBzdHlsZVtwcm9wZXJ0eV0pO1xufSxcbiAgICBfcmVtb3ZlSW5kZXBlbmRlbnRUcmFuc2Zvcm1zID0gZnVuY3Rpb24gX3JlbW92ZUluZGVwZW5kZW50VHJhbnNmb3JtcyhzdHlsZSkge1xuICBpZiAoc3R5bGUudHJhbnNsYXRlKSB7XG4gICAgc3R5bGUucmVtb3ZlUHJvcGVydHkoXCJ0cmFuc2xhdGVcIik7XG4gICAgc3R5bGUucmVtb3ZlUHJvcGVydHkoXCJzY2FsZVwiKTtcbiAgICBzdHlsZS5yZW1vdmVQcm9wZXJ0eShcInJvdGF0ZVwiKTtcbiAgfVxufSxcbiAgICBfcmV2ZXJ0U3R5bGUgPSBmdW5jdGlvbiBfcmV2ZXJ0U3R5bGUoKSB7XG4gIHZhciBwcm9wcyA9IHRoaXMucHJvcHMsXG4gICAgICB0YXJnZXQgPSB0aGlzLnRhcmdldCxcbiAgICAgIHN0eWxlID0gdGFyZ2V0LnN0eWxlLFxuICAgICAgY2FjaGUgPSB0YXJnZXQuX2dzYXAsXG4gICAgICBpLFxuICAgICAgcDtcblxuICBmb3IgKGkgPSAwOyBpIDwgcHJvcHMubGVuZ3RoOyBpICs9IDMpIHtcbiAgICAvLyBzdG9yZWQgbGlrZSB0aGlzOiBwcm9wZXJ0eSwgaXNOb3RDU1MsIHZhbHVlXG4gICAgaWYgKCFwcm9wc1tpICsgMV0pIHtcbiAgICAgIHByb3BzW2kgKyAyXSA/IHN0eWxlW3Byb3BzW2ldXSA9IHByb3BzW2kgKyAyXSA6IHN0eWxlLnJlbW92ZVByb3BlcnR5KHByb3BzW2ldLnN1YnN0cigwLCAyKSA9PT0gXCItLVwiID8gcHJvcHNbaV0gOiBwcm9wc1tpXS5yZXBsYWNlKF9jYXBzRXhwLCBcIi0kMVwiKS50b0xvd2VyQ2FzZSgpKTtcbiAgICB9IGVsc2UgaWYgKHByb3BzW2kgKyAxXSA9PT0gMikge1xuICAgICAgLy8gbm9uLUNTUyB2YWx1ZSAoZnVuY3Rpb24tYmFzZWQpXG4gICAgICB0YXJnZXRbcHJvcHNbaV1dKHByb3BzW2kgKyAyXSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIG5vbi1DU1MgdmFsdWUgKG5vdCBmdW5jdGlvbi1iYXNlZClcbiAgICAgIHRhcmdldFtwcm9wc1tpXV0gPSBwcm9wc1tpICsgMl07XG4gICAgfVxuICB9XG5cbiAgaWYgKHRoaXMudGZtKSB7XG4gICAgZm9yIChwIGluIHRoaXMudGZtKSB7XG4gICAgICBjYWNoZVtwXSA9IHRoaXMudGZtW3BdO1xuICAgIH1cblxuICAgIGlmIChjYWNoZS5zdmcpIHtcbiAgICAgIGNhY2hlLnJlbmRlclRyYW5zZm9ybSgpO1xuICAgICAgdGFyZ2V0LnNldEF0dHJpYnV0ZShcImRhdGEtc3ZnLW9yaWdpblwiLCB0aGlzLnN2Z28gfHwgXCJcIik7XG4gICAgfVxuXG4gICAgaSA9IF9yZXZlcnRpbmcoKTtcblxuICAgIGlmICgoIWkgfHwgIWkuaXNTdGFydCkgJiYgIXN0eWxlW190cmFuc2Zvcm1Qcm9wXSkge1xuICAgICAgX3JlbW92ZUluZGVwZW5kZW50VHJhbnNmb3JtcyhzdHlsZSk7XG5cbiAgICAgIGlmIChjYWNoZS56T3JpZ2luICYmIHN0eWxlW190cmFuc2Zvcm1PcmlnaW5Qcm9wXSkge1xuICAgICAgICBzdHlsZVtfdHJhbnNmb3JtT3JpZ2luUHJvcF0gKz0gXCIgXCIgKyBjYWNoZS56T3JpZ2luICsgXCJweFwiOyAvLyBzaW5jZSB3ZSdyZSB1bmNhY2hpbmcsIHdlIG11c3QgcHV0IHRoZSB6T3JpZ2luIGJhY2sgaW50byB0aGUgdHJhbnNmb3JtT3JpZ2luIHNvIHRoYXQgd2UgY2FuIHB1bGwgaXQgb3V0IGFjY3VyYXRlbHkgd2hlbiB3ZSBwYXJzZSBhZ2Fpbi4gT3RoZXJ3aXNlLCB3ZSdkIGxvc2UgdGhlIHogcG9ydGlvbiBvZiB0aGUgb3JpZ2luIHNpbmNlIHdlIGV4dHJhY3QgaXQgdG8gcHJvdGVjdCBmcm9tIFNhZmFyaSBidWdzLlxuXG4gICAgICAgIGNhY2hlLnpPcmlnaW4gPSAwO1xuICAgICAgICBjYWNoZS5yZW5kZXJUcmFuc2Zvcm0oKTtcbiAgICAgIH1cblxuICAgICAgY2FjaGUudW5jYWNoZSA9IDE7IC8vIGlmIGl0J3MgYSBzdGFydEF0IHRoYXQncyBiZWluZyByZXZlcnRlZCBpbiB0aGUgX2luaXRUd2VlbigpIG9mIHRoZSBjb3JlLCB3ZSBkb24ndCBuZWVkIHRvIHVuY2FjaGUgdHJhbnNmb3Jtcy4gVGhpcyBpcyBwdXJlbHkgYSBwZXJmb3JtYW5jZSBvcHRpbWl6YXRpb24uXG4gICAgfVxuICB9XG59LFxuICAgIF9nZXRTdHlsZVNhdmVyID0gZnVuY3Rpb24gX2dldFN0eWxlU2F2ZXIodGFyZ2V0LCBwcm9wZXJ0aWVzKSB7XG4gIHZhciBzYXZlciA9IHtcbiAgICB0YXJnZXQ6IHRhcmdldCxcbiAgICBwcm9wczogW10sXG4gICAgcmV2ZXJ0OiBfcmV2ZXJ0U3R5bGUsXG4gICAgc2F2ZTogX3NhdmVTdHlsZVxuICB9O1xuICB0YXJnZXQuX2dzYXAgfHwgZ3NhcC5jb3JlLmdldENhY2hlKHRhcmdldCk7IC8vIGp1c3QgbWFrZSBzdXJlIHRoZXJlJ3MgYSBfZ3NhcCBjYWNoZSBkZWZpbmVkIGJlY2F1c2Ugd2UgcmVhZCBmcm9tIGl0IGluIF9zYXZlU3R5bGUoKSBhbmQgaXQncyBtb3JlIGVmZmljaWVudCB0byBqdXN0IGNoZWNrIGl0IGhlcmUgb25jZS5cblxuICBwcm9wZXJ0aWVzICYmIHRhcmdldC5zdHlsZSAmJiB0YXJnZXQubm9kZVR5cGUgJiYgcHJvcGVydGllcy5zcGxpdChcIixcIikuZm9yRWFjaChmdW5jdGlvbiAocCkge1xuICAgIHJldHVybiBzYXZlci5zYXZlKHApO1xuICB9KTsgLy8gbWFrZSBzdXJlIGl0J3MgYSBET00gbm9kZSB0b28uXG5cbiAgcmV0dXJuIHNhdmVyO1xufSxcbiAgICBfc3VwcG9ydHMzRCxcbiAgICBfY3JlYXRlRWxlbWVudCA9IGZ1bmN0aW9uIF9jcmVhdGVFbGVtZW50KHR5cGUsIG5zKSB7XG4gIHZhciBlID0gX2RvYy5jcmVhdGVFbGVtZW50TlMgPyBfZG9jLmNyZWF0ZUVsZW1lbnROUygobnMgfHwgXCJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hodG1sXCIpLnJlcGxhY2UoL15odHRwcy8sIFwiaHR0cFwiKSwgdHlwZSkgOiBfZG9jLmNyZWF0ZUVsZW1lbnQodHlwZSk7IC8vc29tZSBzZXJ2ZXJzIHN3YXAgaW4gaHR0cHMgZm9yIGh0dHAgaW4gdGhlIG5hbWVzcGFjZSB3aGljaCBjYW4gYnJlYWsgdGhpbmdzLCBtYWtpbmcgXCJzdHlsZVwiIGluYWNjZXNzaWJsZS5cblxuICByZXR1cm4gZSAmJiBlLnN0eWxlID8gZSA6IF9kb2MuY3JlYXRlRWxlbWVudCh0eXBlKTsgLy9zb21lIGVudmlyb25tZW50cyB3b24ndCBhbGxvdyBhY2Nlc3MgdG8gdGhlIGVsZW1lbnQncyBzdHlsZSB3aGVuIGNyZWF0ZWQgd2l0aCBhIG5hbWVzcGFjZSBpbiB3aGljaCBjYXNlIHdlIGRlZmF1bHQgdG8gdGhlIHN0YW5kYXJkIGNyZWF0ZUVsZW1lbnQoKSB0byB3b3JrIGFyb3VuZCB0aGUgaXNzdWUuIEFsc28gbm90ZSB0aGF0IHdoZW4gR1NBUCBpcyBlbWJlZGRlZCBkaXJlY3RseSBpbnNpZGUgYW4gU1ZHIGZpbGUsIGNyZWF0ZUVsZW1lbnQoKSB3b24ndCBhbGxvdyBhY2Nlc3MgdG8gdGhlIHN0eWxlIG9iamVjdCBpbiBGaXJlZm94IChzZWUgaHR0cHM6Ly9nc2FwLmNvbS9mb3J1bXMvdG9waWMvMjAyMTUtcHJvYmxlbS11c2luZy10d2Vlbm1heC1pbi1zdGFuZGFsb25lLXNlbGYtY29udGFpbmluZy1zdmctZmlsZS1lcnItY2Fubm90LXNldC1wcm9wZXJ0eS1jc3N0ZXh0LW9mLXVuZGVmaW5lZC8pLlxufSxcbiAgICBfZ2V0Q29tcHV0ZWRQcm9wZXJ0eSA9IGZ1bmN0aW9uIF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgcHJvcGVydHksIHNraXBQcmVmaXhGYWxsYmFjaykge1xuICB2YXIgY3MgPSBnZXRDb21wdXRlZFN0eWxlKHRhcmdldCk7XG4gIHJldHVybiBjc1twcm9wZXJ0eV0gfHwgY3MuZ2V0UHJvcGVydHlWYWx1ZShwcm9wZXJ0eS5yZXBsYWNlKF9jYXBzRXhwLCBcIi0kMVwiKS50b0xvd2VyQ2FzZSgpKSB8fCBjcy5nZXRQcm9wZXJ0eVZhbHVlKHByb3BlcnR5KSB8fCAhc2tpcFByZWZpeEZhbGxiYWNrICYmIF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgX2NoZWNrUHJvcFByZWZpeChwcm9wZXJ0eSkgfHwgcHJvcGVydHksIDEpIHx8IFwiXCI7IC8vY3NzIHZhcmlhYmxlcyBtYXkgbm90IG5lZWQgY2FwcyBzd2FwcGVkIG91dCBmb3IgZGFzaGVzIGFuZCBsb3dlcmNhc2UuXG59LFxuICAgIF9wcmVmaXhlcyA9IFwiTyxNb3osbXMsTXMsV2Via2l0XCIuc3BsaXQoXCIsXCIpLFxuICAgIF9jaGVja1Byb3BQcmVmaXggPSBmdW5jdGlvbiBfY2hlY2tQcm9wUHJlZml4KHByb3BlcnR5LCBlbGVtZW50LCBwcmVmZXJQcmVmaXgpIHtcbiAgdmFyIGUgPSBlbGVtZW50IHx8IF90ZW1wRGl2LFxuICAgICAgcyA9IGUuc3R5bGUsXG4gICAgICBpID0gNTtcblxuICBpZiAocHJvcGVydHkgaW4gcyAmJiAhcHJlZmVyUHJlZml4KSB7XG4gICAgcmV0dXJuIHByb3BlcnR5O1xuICB9XG5cbiAgcHJvcGVydHkgPSBwcm9wZXJ0eS5jaGFyQXQoMCkudG9VcHBlckNhc2UoKSArIHByb3BlcnR5LnN1YnN0cigxKTtcblxuICB3aGlsZSAoaS0tICYmICEoX3ByZWZpeGVzW2ldICsgcHJvcGVydHkgaW4gcykpIHt9XG5cbiAgcmV0dXJuIGkgPCAwID8gbnVsbCA6IChpID09PSAzID8gXCJtc1wiIDogaSA+PSAwID8gX3ByZWZpeGVzW2ldIDogXCJcIikgKyBwcm9wZXJ0eTtcbn0sXG4gICAgX2luaXRDb3JlID0gZnVuY3Rpb24gX2luaXRDb3JlKCkge1xuICBpZiAoX3dpbmRvd0V4aXN0cygpICYmIHdpbmRvdy5kb2N1bWVudCkge1xuICAgIF93aW4gPSB3aW5kb3c7XG4gICAgX2RvYyA9IF93aW4uZG9jdW1lbnQ7XG4gICAgX2RvY0VsZW1lbnQgPSBfZG9jLmRvY3VtZW50RWxlbWVudDtcbiAgICBfdGVtcERpdiA9IF9jcmVhdGVFbGVtZW50KFwiZGl2XCIpIHx8IHtcbiAgICAgIHN0eWxlOiB7fVxuICAgIH07XG4gICAgX3RlbXBEaXZTdHlsZXIgPSBfY3JlYXRlRWxlbWVudChcImRpdlwiKTtcbiAgICBfdHJhbnNmb3JtUHJvcCA9IF9jaGVja1Byb3BQcmVmaXgoX3RyYW5zZm9ybVByb3ApO1xuICAgIF90cmFuc2Zvcm1PcmlnaW5Qcm9wID0gX3RyYW5zZm9ybVByb3AgKyBcIk9yaWdpblwiO1xuICAgIF90ZW1wRGl2LnN0eWxlLmNzc1RleHQgPSBcImJvcmRlci13aWR0aDowO2xpbmUtaGVpZ2h0OjA7cG9zaXRpb246YWJzb2x1dGU7cGFkZGluZzowXCI7IC8vbWFrZSBzdXJlIHRvIG92ZXJyaWRlIGNlcnRhaW4gcHJvcGVydGllcyB0aGF0IG1heSBjb250YW1pbmF0ZSBtZWFzdXJlbWVudHMsIGluIGNhc2UgdGhlIHVzZXIgaGFzIG92ZXJyZWFjaGluZyBzdHlsZSBzaGVldHMuXG5cbiAgICBfc3VwcG9ydHMzRCA9ICEhX2NoZWNrUHJvcFByZWZpeChcInBlcnNwZWN0aXZlXCIpO1xuICAgIF9yZXZlcnRpbmcgPSBnc2FwLmNvcmUucmV2ZXJ0aW5nO1xuICAgIF9wbHVnaW5Jbml0dGVkID0gMTtcbiAgfVxufSxcbiAgICBfZ2V0UmVwYXJlbnRlZENsb25lQkJveCA9IGZ1bmN0aW9uIF9nZXRSZXBhcmVudGVkQ2xvbmVCQm94KHRhcmdldCkge1xuICAvL3dvcmtzIGFyb3VuZCBpc3N1ZXMgaW4gc29tZSBicm93c2VycyAobGlrZSBGaXJlZm94KSB0aGF0IGRvbid0IGNvcnJlY3RseSByZXBvcnQgZ2V0QkJveCgpIG9uIFNWRyBlbGVtZW50cyBpbnNpZGUgYSA8ZGVmcz4gZWxlbWVudCBhbmQvb3IgPG1hc2s+LiBXZSB0cnkgY3JlYXRpbmcgYW4gU1ZHLCBhZGRpbmcgaXQgdG8gdGhlIGRvY3VtZW50RWxlbWVudCBhbmQgdG9zcyB0aGUgZWxlbWVudCBpbiB0aGVyZSBzbyB0aGF0IGl0J3MgZGVmaW5pdGVseSBwYXJ0IG9mIHRoZSByZW5kZXJpbmcgdHJlZSwgdGhlbiBncmFiIHRoZSBiYm94IGFuZCBpZiBpdCB3b3Jrcywgd2UgYWN0dWFsbHkgc3dhcCBvdXQgdGhlIG9yaWdpbmFsIGdldEJCb3goKSBtZXRob2QgZm9yIG91ciBvd24gdGhhdCBkb2VzIHRoZXNlIGV4dHJhIHN0ZXBzIHdoZW5ldmVyIGdldEJCb3ggaXMgbmVlZGVkLiBUaGlzIGhlbHBzIGVuc3VyZSB0aGF0IHBlcmZvcm1hbmNlIGlzIG9wdGltYWwgKG9ubHkgZG8gYWxsIHRoZXNlIGV4dHJhIHN0ZXBzIHdoZW4gYWJzb2x1dGVseSBuZWNlc3NhcnkuLi5tb3N0IGVsZW1lbnRzIGRvbid0IG5lZWQgaXQpLlxuICB2YXIgb3duZXIgPSB0YXJnZXQub3duZXJTVkdFbGVtZW50LFxuICAgICAgc3ZnID0gX2NyZWF0ZUVsZW1lbnQoXCJzdmdcIiwgb3duZXIgJiYgb3duZXIuZ2V0QXR0cmlidXRlKFwieG1sbnNcIikgfHwgXCJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2Z1wiKSxcbiAgICAgIGNsb25lID0gdGFyZ2V0LmNsb25lTm9kZSh0cnVlKSxcbiAgICAgIGJib3g7XG5cbiAgY2xvbmUuc3R5bGUuZGlzcGxheSA9IFwiYmxvY2tcIjtcbiAgc3ZnLmFwcGVuZENoaWxkKGNsb25lKTtcblxuICBfZG9jRWxlbWVudC5hcHBlbmRDaGlsZChzdmcpO1xuXG4gIHRyeSB7XG4gICAgYmJveCA9IGNsb25lLmdldEJCb3goKTtcbiAgfSBjYXRjaCAoZSkge31cblxuICBzdmcucmVtb3ZlQ2hpbGQoY2xvbmUpO1xuXG4gIF9kb2NFbGVtZW50LnJlbW92ZUNoaWxkKHN2Zyk7XG5cbiAgcmV0dXJuIGJib3g7XG59LFxuICAgIF9nZXRBdHRyaWJ1dGVGYWxsYmFja3MgPSBmdW5jdGlvbiBfZ2V0QXR0cmlidXRlRmFsbGJhY2tzKHRhcmdldCwgYXR0cmlidXRlc0FycmF5KSB7XG4gIHZhciBpID0gYXR0cmlidXRlc0FycmF5Lmxlbmd0aDtcblxuICB3aGlsZSAoaS0tKSB7XG4gICAgaWYgKHRhcmdldC5oYXNBdHRyaWJ1dGUoYXR0cmlidXRlc0FycmF5W2ldKSkge1xuICAgICAgcmV0dXJuIHRhcmdldC5nZXRBdHRyaWJ1dGUoYXR0cmlidXRlc0FycmF5W2ldKTtcbiAgICB9XG4gIH1cbn0sXG4gICAgX2dldEJCb3ggPSBmdW5jdGlvbiBfZ2V0QkJveCh0YXJnZXQpIHtcbiAgdmFyIGJvdW5kcywgY2xvbmVkO1xuXG4gIHRyeSB7XG4gICAgYm91bmRzID0gdGFyZ2V0LmdldEJCb3goKTsgLy9GaXJlZm94IHRocm93cyBlcnJvcnMgaWYgeW91IHRyeSBjYWxsaW5nIGdldEJCb3goKSBvbiBhbiBTVkcgZWxlbWVudCB0aGF0J3Mgbm90IHJlbmRlcmVkIChsaWtlIGluIGEgPHN5bWJvbD4gb3IgPGRlZnM+KS4gaHR0cHM6Ly9idWd6aWxsYS5tb3ppbGxhLm9yZy9zaG93X2J1Zy5jZ2k/aWQ9NjEyMTE4XG4gIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgYm91bmRzID0gX2dldFJlcGFyZW50ZWRDbG9uZUJCb3godGFyZ2V0KTtcbiAgICBjbG9uZWQgPSAxO1xuICB9XG5cbiAgYm91bmRzICYmIChib3VuZHMud2lkdGggfHwgYm91bmRzLmhlaWdodCkgfHwgY2xvbmVkIHx8IChib3VuZHMgPSBfZ2V0UmVwYXJlbnRlZENsb25lQkJveCh0YXJnZXQpKTsgLy9zb21lIGJyb3dzZXJzIChsaWtlIEZpcmVmb3gpIG1pc3JlcG9ydCB0aGUgYm91bmRzIGlmIHRoZSBlbGVtZW50IGhhcyB6ZXJvIHdpZHRoIGFuZCBoZWlnaHQgKGl0IGp1c3QgYXNzdW1lcyBpdCdzIGF0IHg6MCwgeTowKSwgdGh1cyB3ZSBuZWVkIHRvIG1hbnVhbGx5IGdyYWIgdGhlIHBvc2l0aW9uIGluIHRoYXQgY2FzZS5cblxuICByZXR1cm4gYm91bmRzICYmICFib3VuZHMud2lkdGggJiYgIWJvdW5kcy54ICYmICFib3VuZHMueSA/IHtcbiAgICB4OiArX2dldEF0dHJpYnV0ZUZhbGxiYWNrcyh0YXJnZXQsIFtcInhcIiwgXCJjeFwiLCBcIngxXCJdKSB8fCAwLFxuICAgIHk6ICtfZ2V0QXR0cmlidXRlRmFsbGJhY2tzKHRhcmdldCwgW1wieVwiLCBcImN5XCIsIFwieTFcIl0pIHx8IDAsXG4gICAgd2lkdGg6IDAsXG4gICAgaGVpZ2h0OiAwXG4gIH0gOiBib3VuZHM7XG59LFxuICAgIF9pc1NWRyA9IGZ1bmN0aW9uIF9pc1NWRyhlKSB7XG4gIHJldHVybiAhIShlLmdldENUTSAmJiAoIWUucGFyZW50Tm9kZSB8fCBlLm93bmVyU1ZHRWxlbWVudCkgJiYgX2dldEJCb3goZSkpO1xufSxcbiAgICAvL3JlcG9ydHMgaWYgdGhlIGVsZW1lbnQgaXMgYW4gU1ZHIG9uIHdoaWNoIGdldEJCb3goKSBhY3R1YWxseSB3b3Jrc1xuX3JlbW92ZVByb3BlcnR5ID0gZnVuY3Rpb24gX3JlbW92ZVByb3BlcnR5KHRhcmdldCwgcHJvcGVydHkpIHtcbiAgaWYgKHByb3BlcnR5KSB7XG4gICAgdmFyIHN0eWxlID0gdGFyZ2V0LnN0eWxlLFxuICAgICAgICBmaXJzdDJDaGFycztcblxuICAgIGlmIChwcm9wZXJ0eSBpbiBfdHJhbnNmb3JtUHJvcHMgJiYgcHJvcGVydHkgIT09IF90cmFuc2Zvcm1PcmlnaW5Qcm9wKSB7XG4gICAgICBwcm9wZXJ0eSA9IF90cmFuc2Zvcm1Qcm9wO1xuICAgIH1cblxuICAgIGlmIChzdHlsZS5yZW1vdmVQcm9wZXJ0eSkge1xuICAgICAgZmlyc3QyQ2hhcnMgPSBwcm9wZXJ0eS5zdWJzdHIoMCwgMik7XG5cbiAgICAgIGlmIChmaXJzdDJDaGFycyA9PT0gXCJtc1wiIHx8IHByb3BlcnR5LnN1YnN0cigwLCA2KSA9PT0gXCJ3ZWJraXRcIikge1xuICAgICAgICAvL01pY3Jvc29mdCBhbmQgc29tZSBXZWJraXQgYnJvd3NlcnMgZG9uJ3QgY29uZm9ybSB0byB0aGUgc3RhbmRhcmQgb2YgY2FwaXRhbGl6aW5nIHRoZSBmaXJzdCBwcmVmaXggY2hhcmFjdGVyLCBzbyB3ZSBhZGp1c3Qgc28gdGhhdCB3aGVuIHdlIHByZWZpeCB0aGUgY2FwcyB3aXRoIGEgZGFzaCwgaXQncyBjb3JyZWN0IChvdGhlcndpc2UgaXQnZCBiZSBcIm1zLXRyYW5zZm9ybVwiIGluc3RlYWQgb2YgXCItbXMtdHJhbnNmb3JtXCIgZm9yIElFOSwgZm9yIGV4YW1wbGUpXG4gICAgICAgIHByb3BlcnR5ID0gXCItXCIgKyBwcm9wZXJ0eTtcbiAgICAgIH1cblxuICAgICAgc3R5bGUucmVtb3ZlUHJvcGVydHkoZmlyc3QyQ2hhcnMgPT09IFwiLS1cIiA/IHByb3BlcnR5IDogcHJvcGVydHkucmVwbGFjZShfY2Fwc0V4cCwgXCItJDFcIikudG9Mb3dlckNhc2UoKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vbm90ZTogb2xkIHZlcnNpb25zIG9mIElFIHVzZSBcInJlbW92ZUF0dHJpYnV0ZSgpXCIgaW5zdGVhZCBvZiBcInJlbW92ZVByb3BlcnR5KClcIlxuICAgICAgc3R5bGUucmVtb3ZlQXR0cmlidXRlKHByb3BlcnR5KTtcbiAgICB9XG4gIH1cbn0sXG4gICAgX2FkZE5vblR3ZWVuaW5nUFQgPSBmdW5jdGlvbiBfYWRkTm9uVHdlZW5pbmdQVChwbHVnaW4sIHRhcmdldCwgcHJvcGVydHksIGJlZ2lubmluZywgZW5kLCBvbmx5U2V0QXRFbmQpIHtcbiAgdmFyIHB0ID0gbmV3IFByb3BUd2VlbihwbHVnaW4uX3B0LCB0YXJnZXQsIHByb3BlcnR5LCAwLCAxLCBvbmx5U2V0QXRFbmQgPyBfcmVuZGVyTm9uVHdlZW5pbmdWYWx1ZU9ubHlBdEVuZCA6IF9yZW5kZXJOb25Ud2VlbmluZ1ZhbHVlKTtcbiAgcGx1Z2luLl9wdCA9IHB0O1xuICBwdC5iID0gYmVnaW5uaW5nO1xuICBwdC5lID0gZW5kO1xuXG4gIHBsdWdpbi5fcHJvcHMucHVzaChwcm9wZXJ0eSk7XG5cbiAgcmV0dXJuIHB0O1xufSxcbiAgICBfbm9uQ29udmVydGlibGVVbml0cyA9IHtcbiAgZGVnOiAxLFxuICByYWQ6IDEsXG4gIHR1cm46IDFcbn0sXG4gICAgX25vblN0YW5kYXJkTGF5b3V0cyA9IHtcbiAgZ3JpZDogMSxcbiAgZmxleDogMVxufSxcbiAgICAvL3Rha2VzIGEgc2luZ2xlIHZhbHVlIGxpa2UgMjBweCBhbmQgY29udmVydHMgaXQgdG8gdGhlIHVuaXQgc3BlY2lmaWVkLCBsaWtlIFwiJVwiLCByZXR1cm5pbmcgb25seSB0aGUgbnVtZXJpYyBhbW91bnQuXG5fY29udmVydFRvVW5pdCA9IGZ1bmN0aW9uIF9jb252ZXJ0VG9Vbml0KHRhcmdldCwgcHJvcGVydHksIHZhbHVlLCB1bml0KSB7XG4gIHZhciBjdXJWYWx1ZSA9IHBhcnNlRmxvYXQodmFsdWUpIHx8IDAsXG4gICAgICBjdXJVbml0ID0gKHZhbHVlICsgXCJcIikudHJpbSgpLnN1YnN0cigoY3VyVmFsdWUgKyBcIlwiKS5sZW5ndGgpIHx8IFwicHhcIixcbiAgICAgIC8vIHNvbWUgYnJvd3NlcnMgbGVhdmUgZXh0cmEgd2hpdGVzcGFjZSBhdCB0aGUgYmVnaW5uaW5nIG9mIENTUyB2YXJpYWJsZXMsIGhlbmNlIHRoZSBuZWVkIHRvIHRyaW0oKVxuICBzdHlsZSA9IF90ZW1wRGl2LnN0eWxlLFxuICAgICAgaG9yaXpvbnRhbCA9IF9ob3Jpem9udGFsRXhwLnRlc3QocHJvcGVydHkpLFxuICAgICAgaXNSb290U1ZHID0gdGFyZ2V0LnRhZ05hbWUudG9Mb3dlckNhc2UoKSA9PT0gXCJzdmdcIixcbiAgICAgIG1lYXN1cmVQcm9wZXJ0eSA9IChpc1Jvb3RTVkcgPyBcImNsaWVudFwiIDogXCJvZmZzZXRcIikgKyAoaG9yaXpvbnRhbCA/IFwiV2lkdGhcIiA6IFwiSGVpZ2h0XCIpLFxuICAgICAgYW1vdW50ID0gMTAwLFxuICAgICAgdG9QaXhlbHMgPSB1bml0ID09PSBcInB4XCIsXG4gICAgICB0b1BlcmNlbnQgPSB1bml0ID09PSBcIiVcIixcbiAgICAgIHB4LFxuICAgICAgcGFyZW50LFxuICAgICAgY2FjaGUsXG4gICAgICBpc1NWRztcblxuICBpZiAodW5pdCA9PT0gY3VyVW5pdCB8fCAhY3VyVmFsdWUgfHwgX25vbkNvbnZlcnRpYmxlVW5pdHNbdW5pdF0gfHwgX25vbkNvbnZlcnRpYmxlVW5pdHNbY3VyVW5pdF0pIHtcbiAgICByZXR1cm4gY3VyVmFsdWU7XG4gIH1cblxuICBjdXJVbml0ICE9PSBcInB4XCIgJiYgIXRvUGl4ZWxzICYmIChjdXJWYWx1ZSA9IF9jb252ZXJ0VG9Vbml0KHRhcmdldCwgcHJvcGVydHksIHZhbHVlLCBcInB4XCIpKTtcbiAgaXNTVkcgPSB0YXJnZXQuZ2V0Q1RNICYmIF9pc1NWRyh0YXJnZXQpO1xuXG4gIGlmICgodG9QZXJjZW50IHx8IGN1clVuaXQgPT09IFwiJVwiKSAmJiAoX3RyYW5zZm9ybVByb3BzW3Byb3BlcnR5XSB8fCB+cHJvcGVydHkuaW5kZXhPZihcImFkaXVzXCIpKSkge1xuICAgIHB4ID0gaXNTVkcgPyB0YXJnZXQuZ2V0QkJveCgpW2hvcml6b250YWwgPyBcIndpZHRoXCIgOiBcImhlaWdodFwiXSA6IHRhcmdldFttZWFzdXJlUHJvcGVydHldO1xuICAgIHJldHVybiBfcm91bmQodG9QZXJjZW50ID8gY3VyVmFsdWUgLyBweCAqIGFtb3VudCA6IGN1clZhbHVlIC8gMTAwICogcHgpO1xuICB9XG5cbiAgc3R5bGVbaG9yaXpvbnRhbCA/IFwid2lkdGhcIiA6IFwiaGVpZ2h0XCJdID0gYW1vdW50ICsgKHRvUGl4ZWxzID8gY3VyVW5pdCA6IHVuaXQpO1xuICBwYXJlbnQgPSB1bml0ICE9PSBcInJlbVwiICYmIH5wcm9wZXJ0eS5pbmRleE9mKFwiYWRpdXNcIikgfHwgdW5pdCA9PT0gXCJlbVwiICYmIHRhcmdldC5hcHBlbmRDaGlsZCAmJiAhaXNSb290U1ZHID8gdGFyZ2V0IDogdGFyZ2V0LnBhcmVudE5vZGU7XG5cbiAgaWYgKGlzU1ZHKSB7XG4gICAgcGFyZW50ID0gKHRhcmdldC5vd25lclNWR0VsZW1lbnQgfHwge30pLnBhcmVudE5vZGU7XG4gIH1cblxuICBpZiAoIXBhcmVudCB8fCBwYXJlbnQgPT09IF9kb2MgfHwgIXBhcmVudC5hcHBlbmRDaGlsZCkge1xuICAgIHBhcmVudCA9IF9kb2MuYm9keTtcbiAgfVxuXG4gIGNhY2hlID0gcGFyZW50Ll9nc2FwO1xuXG4gIGlmIChjYWNoZSAmJiB0b1BlcmNlbnQgJiYgY2FjaGUud2lkdGggJiYgaG9yaXpvbnRhbCAmJiBjYWNoZS50aW1lID09PSBfdGlja2VyLnRpbWUgJiYgIWNhY2hlLnVuY2FjaGUpIHtcbiAgICByZXR1cm4gX3JvdW5kKGN1clZhbHVlIC8gY2FjaGUud2lkdGggKiBhbW91bnQpO1xuICB9IGVsc2Uge1xuICAgIGlmICh0b1BlcmNlbnQgJiYgKHByb3BlcnR5ID09PSBcImhlaWdodFwiIHx8IHByb3BlcnR5ID09PSBcIndpZHRoXCIpKSB7XG4gICAgICAvLyBpZiB3ZSdyZSBkZWFsaW5nIHdpdGggd2lkdGgvaGVpZ2h0IHRoYXQncyBpbnNpZGUgYSBjb250YWluZXIgd2l0aCBwYWRkaW5nIGFuZC9vciBpdCdzIGEgZmxleGJveC9ncmlkIGNvbnRhaW5lciwgd2UgbXVzdCBhcHBseSBpdCB0byB0aGUgdGFyZ2V0IGl0c2VsZiByYXRoZXIgdGhhbiB0aGUgX3RlbXBEaXYgaW4gb3JkZXIgdG8gZW5zdXJlIGNvbXBsZXRlIGFjY3VyYWN5LCBmYWN0b3JpbmcgaW4gdGhlIHBhcmVudCdzIHBhZGRpbmcuXG4gICAgICB2YXIgdiA9IHRhcmdldC5zdHlsZVtwcm9wZXJ0eV07XG4gICAgICB0YXJnZXQuc3R5bGVbcHJvcGVydHldID0gYW1vdW50ICsgdW5pdDtcbiAgICAgIHB4ID0gdGFyZ2V0W21lYXN1cmVQcm9wZXJ0eV07XG4gICAgICB2ID8gdGFyZ2V0LnN0eWxlW3Byb3BlcnR5XSA9IHYgOiBfcmVtb3ZlUHJvcGVydHkodGFyZ2V0LCBwcm9wZXJ0eSk7XG4gICAgfSBlbHNlIHtcbiAgICAgICh0b1BlcmNlbnQgfHwgY3VyVW5pdCA9PT0gXCIlXCIpICYmICFfbm9uU3RhbmRhcmRMYXlvdXRzW19nZXRDb21wdXRlZFByb3BlcnR5KHBhcmVudCwgXCJkaXNwbGF5XCIpXSAmJiAoc3R5bGUucG9zaXRpb24gPSBfZ2V0Q29tcHV0ZWRQcm9wZXJ0eSh0YXJnZXQsIFwicG9zaXRpb25cIikpO1xuICAgICAgcGFyZW50ID09PSB0YXJnZXQgJiYgKHN0eWxlLnBvc2l0aW9uID0gXCJzdGF0aWNcIik7IC8vIGxpa2UgZm9yIGJvcmRlclJhZGl1cywgaWYgaXQncyBhICUgd2UgbXVzdCBoYXZlIGl0IHJlbGF0aXZlIHRvIHRoZSB0YXJnZXQgaXRzZWxmIGJ1dCB0aGF0IG1heSBub3QgaGF2ZSBwb3NpdGlvbjogcmVsYXRpdmUgb3IgcG9zaXRpb246IGFic29sdXRlIGluIHdoaWNoIGNhc2UgaXQnZCBnbyB1cCB0aGUgY2hhaW4gdW50aWwgaXQgZmluZHMgaXRzIG9mZnNldFBhcmVudCAoYmFkKS4gcG9zaXRpb246IHN0YXRpYyBwcm90ZWN0cyBhZ2FpbnN0IHRoYXQuXG5cbiAgICAgIHBhcmVudC5hcHBlbmRDaGlsZChfdGVtcERpdik7XG4gICAgICBweCA9IF90ZW1wRGl2W21lYXN1cmVQcm9wZXJ0eV07XG4gICAgICBwYXJlbnQucmVtb3ZlQ2hpbGQoX3RlbXBEaXYpO1xuICAgICAgc3R5bGUucG9zaXRpb24gPSBcImFic29sdXRlXCI7XG4gICAgfVxuXG4gICAgaWYgKGhvcml6b250YWwgJiYgdG9QZXJjZW50KSB7XG4gICAgICBjYWNoZSA9IF9nZXRDYWNoZShwYXJlbnQpO1xuICAgICAgY2FjaGUudGltZSA9IF90aWNrZXIudGltZTtcbiAgICAgIGNhY2hlLndpZHRoID0gcGFyZW50W21lYXN1cmVQcm9wZXJ0eV07XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIF9yb3VuZCh0b1BpeGVscyA/IHB4ICogY3VyVmFsdWUgLyBhbW91bnQgOiBweCAmJiBjdXJWYWx1ZSA/IGFtb3VudCAvIHB4ICogY3VyVmFsdWUgOiAwKTtcbn0sXG4gICAgX2dldCA9IGZ1bmN0aW9uIF9nZXQodGFyZ2V0LCBwcm9wZXJ0eSwgdW5pdCwgdW5jYWNoZSkge1xuICB2YXIgdmFsdWU7XG4gIF9wbHVnaW5Jbml0dGVkIHx8IF9pbml0Q29yZSgpO1xuXG4gIGlmIChwcm9wZXJ0eSBpbiBfcHJvcGVydHlBbGlhc2VzICYmIHByb3BlcnR5ICE9PSBcInRyYW5zZm9ybVwiKSB7XG4gICAgcHJvcGVydHkgPSBfcHJvcGVydHlBbGlhc2VzW3Byb3BlcnR5XTtcblxuICAgIGlmICh+cHJvcGVydHkuaW5kZXhPZihcIixcIikpIHtcbiAgICAgIHByb3BlcnR5ID0gcHJvcGVydHkuc3BsaXQoXCIsXCIpWzBdO1xuICAgIH1cbiAgfVxuXG4gIGlmIChfdHJhbnNmb3JtUHJvcHNbcHJvcGVydHldICYmIHByb3BlcnR5ICE9PSBcInRyYW5zZm9ybVwiKSB7XG4gICAgdmFsdWUgPSBfcGFyc2VUcmFuc2Zvcm0odGFyZ2V0LCB1bmNhY2hlKTtcbiAgICB2YWx1ZSA9IHByb3BlcnR5ICE9PSBcInRyYW5zZm9ybU9yaWdpblwiID8gdmFsdWVbcHJvcGVydHldIDogdmFsdWUuc3ZnID8gdmFsdWUub3JpZ2luIDogX2ZpcnN0VHdvT25seShfZ2V0Q29tcHV0ZWRQcm9wZXJ0eSh0YXJnZXQsIF90cmFuc2Zvcm1PcmlnaW5Qcm9wKSkgKyBcIiBcIiArIHZhbHVlLnpPcmlnaW4gKyBcInB4XCI7XG4gIH0gZWxzZSB7XG4gICAgdmFsdWUgPSB0YXJnZXQuc3R5bGVbcHJvcGVydHldO1xuXG4gICAgaWYgKCF2YWx1ZSB8fCB2YWx1ZSA9PT0gXCJhdXRvXCIgfHwgdW5jYWNoZSB8fCB+KHZhbHVlICsgXCJcIikuaW5kZXhPZihcImNhbGMoXCIpKSB7XG4gICAgICB2YWx1ZSA9IF9zcGVjaWFsUHJvcHNbcHJvcGVydHldICYmIF9zcGVjaWFsUHJvcHNbcHJvcGVydHldKHRhcmdldCwgcHJvcGVydHksIHVuaXQpIHx8IF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgcHJvcGVydHkpIHx8IF9nZXRQcm9wZXJ0eSh0YXJnZXQsIHByb3BlcnR5KSB8fCAocHJvcGVydHkgPT09IFwib3BhY2l0eVwiID8gMSA6IDApOyAvLyBub3RlOiBzb21lIGJyb3dzZXJzLCBsaWtlIEZpcmVmb3gsIGRvbid0IHJlcG9ydCBib3JkZXJSYWRpdXMgY29ycmVjdGx5ISBJbnN0ZWFkLCBpdCBvbmx5IHJlcG9ydHMgZXZlcnkgY29ybmVyIGxpa2UgIGJvcmRlclRvcExlZnRSYWRpdXNcbiAgICB9XG4gIH1cblxuICByZXR1cm4gdW5pdCAmJiAhfih2YWx1ZSArIFwiXCIpLnRyaW0oKS5pbmRleE9mKFwiIFwiKSA/IF9jb252ZXJ0VG9Vbml0KHRhcmdldCwgcHJvcGVydHksIHZhbHVlLCB1bml0KSArIHVuaXQgOiB2YWx1ZTtcbn0sXG4gICAgX3R3ZWVuQ29tcGxleENTU1N0cmluZyA9IGZ1bmN0aW9uIF90d2VlbkNvbXBsZXhDU1NTdHJpbmcodGFyZ2V0LCBwcm9wLCBzdGFydCwgZW5kKSB7XG4gIC8vIG5vdGU6IHdlIGNhbGwgX3R3ZWVuQ29tcGxleENTU1N0cmluZy5jYWxsKHBsdWdpbkluc3RhbmNlLi4uKSB0byBlbnN1cmUgdGhhdCBpdCdzIHNjb3BlZCBwcm9wZXJseS4gV2UgbWF5IGNhbGwgaXQgZnJvbSB3aXRoaW4gYSBwbHVnaW4gdG9vLCB0aHVzIFwidGhpc1wiIHdvdWxkIHJlZmVyIHRvIHRoZSBwbHVnaW4uXG4gIGlmICghc3RhcnQgfHwgc3RhcnQgPT09IFwibm9uZVwiKSB7XG4gICAgLy8gc29tZSBicm93c2VycyBsaWtlIFNhZmFyaSBhY3R1YWxseSBQUkVGRVIgdGhlIHByZWZpeGVkIHByb3BlcnR5IGFuZCBtaXMtcmVwb3J0IHRoZSB1bnByZWZpeGVkIHZhbHVlIGxpa2UgY2xpcFBhdGggKEJVRykuIEluIG90aGVyIHdvcmRzLCBldmVuIHRob3VnaCBjbGlwUGF0aCBleGlzdHMgaW4gdGhlIHN0eWxlIChcImNsaXBQYXRoXCIgaW4gdGFyZ2V0LnN0eWxlKSBhbmQgaXQncyBzZXQgaW4gdGhlIENTUyBwcm9wZXJseSAoYWxvbmcgd2l0aCAtd2Via2l0LWNsaXAtcGF0aCksIFNhZmFyaSByZXBvcnRzIGNsaXBQYXRoIGFzIFwibm9uZVwiIHdoZXJlYXMgV2Via2l0Q2xpcFBhdGggcmVwb3J0cyBhY2N1cmF0ZWx5IGxpa2UgXCJlbGxpcHNlKDEwMCUgMCUgYXQgNTAlIDAlKVwiLCBzbyBpbiB0aGlzIGNhc2Ugd2UgbXVzdCBTV0lUQ0ggdG8gdXNpbmcgdGhlIHByZWZpeGVkIHByb3BlcnR5IGluc3RlYWQuIFNlZSBodHRwczovL2dzYXAuY29tL2ZvcnVtcy90b3BpYy8xODMxMC1jbGlwcGF0aC1kb2VzbnQtd29yay1vbi1pb3MvXG4gICAgdmFyIHAgPSBfY2hlY2tQcm9wUHJlZml4KHByb3AsIHRhcmdldCwgMSksXG4gICAgICAgIHMgPSBwICYmIF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgcCwgMSk7XG5cbiAgICBpZiAocyAmJiBzICE9PSBzdGFydCkge1xuICAgICAgcHJvcCA9IHA7XG4gICAgICBzdGFydCA9IHM7XG4gICAgfSBlbHNlIGlmIChwcm9wID09PSBcImJvcmRlckNvbG9yXCIpIHtcbiAgICAgIHN0YXJ0ID0gX2dldENvbXB1dGVkUHJvcGVydHkodGFyZ2V0LCBcImJvcmRlclRvcENvbG9yXCIpOyAvLyBGaXJlZm94IGJ1ZzogYWx3YXlzIHJlcG9ydHMgXCJib3JkZXJDb2xvclwiIGFzIFwiXCIsIHNvIHdlIG11c3QgZmFsbCBiYWNrIHRvIGJvcmRlclRvcENvbG9yLiBTZWUgaHR0cHM6Ly9nc2FwLmNvbS9mb3J1bXMvdG9waWMvMjQ1ODMtaG93LXRvLXJldHVybi1jb2xvcnMtdGhhdC1pLWhhZC1hZnRlci1yZXZlcnNlL1xuICAgIH1cbiAgfVxuXG4gIHZhciBwdCA9IG5ldyBQcm9wVHdlZW4odGhpcy5fcHQsIHRhcmdldC5zdHlsZSwgcHJvcCwgMCwgMSwgX3JlbmRlckNvbXBsZXhTdHJpbmcpLFxuICAgICAgaW5kZXggPSAwLFxuICAgICAgbWF0Y2hJbmRleCA9IDAsXG4gICAgICBhLFxuICAgICAgcmVzdWx0LFxuICAgICAgc3RhcnRWYWx1ZXMsXG4gICAgICBzdGFydE51bSxcbiAgICAgIGNvbG9yLFxuICAgICAgc3RhcnRWYWx1ZSxcbiAgICAgIGVuZFZhbHVlLFxuICAgICAgZW5kTnVtLFxuICAgICAgY2h1bmssXG4gICAgICBlbmRVbml0LFxuICAgICAgc3RhcnRVbml0LFxuICAgICAgZW5kVmFsdWVzO1xuICBwdC5iID0gc3RhcnQ7XG4gIHB0LmUgPSBlbmQ7XG4gIHN0YXJ0ICs9IFwiXCI7IC8vIGVuc3VyZSB2YWx1ZXMgYXJlIHN0cmluZ3NcblxuICBlbmQgKz0gXCJcIjtcblxuICBpZiAoZW5kLnN1YnN0cmluZygwLCA2KSA9PT0gXCJ2YXIoLS1cIikge1xuICAgIGVuZCA9IF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgZW5kLnN1YnN0cmluZyg0LCBlbmQuaW5kZXhPZihcIilcIikpKTtcbiAgfVxuXG4gIGlmIChlbmQgPT09IFwiYXV0b1wiKSB7XG4gICAgc3RhcnRWYWx1ZSA9IHRhcmdldC5zdHlsZVtwcm9wXTtcbiAgICB0YXJnZXQuc3R5bGVbcHJvcF0gPSBlbmQ7XG4gICAgZW5kID0gX2dldENvbXB1dGVkUHJvcGVydHkodGFyZ2V0LCBwcm9wKSB8fCBlbmQ7XG4gICAgc3RhcnRWYWx1ZSA/IHRhcmdldC5zdHlsZVtwcm9wXSA9IHN0YXJ0VmFsdWUgOiBfcmVtb3ZlUHJvcGVydHkodGFyZ2V0LCBwcm9wKTtcbiAgfVxuXG4gIGEgPSBbc3RhcnQsIGVuZF07XG5cbiAgX2NvbG9yU3RyaW5nRmlsdGVyKGEpOyAvLyBwYXNzIGFuIGFycmF5IHdpdGggdGhlIHN0YXJ0aW5nIGFuZCBlbmRpbmcgdmFsdWVzIGFuZCBsZXQgdGhlIGZpbHRlciBkbyB3aGF0ZXZlciBpdCBuZWVkcyB0byB0aGUgdmFsdWVzLiBJZiBjb2xvcnMgYXJlIGZvdW5kLCBpdCByZXR1cm5zIHRydWUgYW5kIHRoZW4gd2UgbXVzdCBtYXRjaCB3aGVyZSB0aGUgY29sb3Igc2hvd3MgdXAgb3JkZXItd2lzZSBiZWNhdXNlIGZvciB0aGluZ3MgbGlrZSBib3hTaGFkb3csIHNvbWV0aW1lcyB0aGUgYnJvd3NlciBwcm92aWRlcyB0aGUgY29tcHV0ZWQgdmFsdWVzIHdpdGggdGhlIGNvbG9yIEZJUlNULCBidXQgdGhlIHVzZXIgcHJvdmlkZXMgaXQgd2l0aCB0aGUgY29sb3IgTEFTVCwgc28gZmxpcCB0aGVtIGlmIG5lY2Vzc2FyeS4gU2FtZSBmb3IgZHJvcC1zaGFkb3coKS5cblxuXG4gIHN0YXJ0ID0gYVswXTtcbiAgZW5kID0gYVsxXTtcbiAgc3RhcnRWYWx1ZXMgPSBzdGFydC5tYXRjaChfbnVtV2l0aFVuaXRFeHApIHx8IFtdO1xuICBlbmRWYWx1ZXMgPSBlbmQubWF0Y2goX251bVdpdGhVbml0RXhwKSB8fCBbXTtcblxuICBpZiAoZW5kVmFsdWVzLmxlbmd0aCkge1xuICAgIHdoaWxlIChyZXN1bHQgPSBfbnVtV2l0aFVuaXRFeHAuZXhlYyhlbmQpKSB7XG4gICAgICBlbmRWYWx1ZSA9IHJlc3VsdFswXTtcbiAgICAgIGNodW5rID0gZW5kLnN1YnN0cmluZyhpbmRleCwgcmVzdWx0LmluZGV4KTtcblxuICAgICAgaWYgKGNvbG9yKSB7XG4gICAgICAgIGNvbG9yID0gKGNvbG9yICsgMSkgJSA1O1xuICAgICAgfSBlbHNlIGlmIChjaHVuay5zdWJzdHIoLTUpID09PSBcInJnYmEoXCIgfHwgY2h1bmsuc3Vic3RyKC01KSA9PT0gXCJoc2xhKFwiKSB7XG4gICAgICAgIGNvbG9yID0gMTtcbiAgICAgIH1cblxuICAgICAgaWYgKGVuZFZhbHVlICE9PSAoc3RhcnRWYWx1ZSA9IHN0YXJ0VmFsdWVzW21hdGNoSW5kZXgrK10gfHwgXCJcIikpIHtcbiAgICAgICAgc3RhcnROdW0gPSBwYXJzZUZsb2F0KHN0YXJ0VmFsdWUpIHx8IDA7XG4gICAgICAgIHN0YXJ0VW5pdCA9IHN0YXJ0VmFsdWUuc3Vic3RyKChzdGFydE51bSArIFwiXCIpLmxlbmd0aCk7XG4gICAgICAgIGVuZFZhbHVlLmNoYXJBdCgxKSA9PT0gXCI9XCIgJiYgKGVuZFZhbHVlID0gX3BhcnNlUmVsYXRpdmUoc3RhcnROdW0sIGVuZFZhbHVlKSArIHN0YXJ0VW5pdCk7XG4gICAgICAgIGVuZE51bSA9IHBhcnNlRmxvYXQoZW5kVmFsdWUpO1xuICAgICAgICBlbmRVbml0ID0gZW5kVmFsdWUuc3Vic3RyKChlbmROdW0gKyBcIlwiKS5sZW5ndGgpO1xuICAgICAgICBpbmRleCA9IF9udW1XaXRoVW5pdEV4cC5sYXN0SW5kZXggLSBlbmRVbml0Lmxlbmd0aDtcblxuICAgICAgICBpZiAoIWVuZFVuaXQpIHtcbiAgICAgICAgICAvL2lmIHNvbWV0aGluZyBsaWtlIFwicGVyc3BlY3RpdmU6MzAwXCIgaXMgcGFzc2VkIGluIGFuZCB3ZSBtdXN0IGFkZCBhIHVuaXQgdG8gdGhlIGVuZFxuICAgICAgICAgIGVuZFVuaXQgPSBlbmRVbml0IHx8IF9jb25maWcudW5pdHNbcHJvcF0gfHwgc3RhcnRVbml0O1xuXG4gICAgICAgICAgaWYgKGluZGV4ID09PSBlbmQubGVuZ3RoKSB7XG4gICAgICAgICAgICBlbmQgKz0gZW5kVW5pdDtcbiAgICAgICAgICAgIHB0LmUgKz0gZW5kVW5pdDtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBpZiAoc3RhcnRVbml0ICE9PSBlbmRVbml0KSB7XG4gICAgICAgICAgc3RhcnROdW0gPSBfY29udmVydFRvVW5pdCh0YXJnZXQsIHByb3AsIHN0YXJ0VmFsdWUsIGVuZFVuaXQpIHx8IDA7XG4gICAgICAgIH0gLy8gdGhlc2UgbmVzdGVkIFByb3BUd2VlbnMgYXJlIGhhbmRsZWQgaW4gYSBzcGVjaWFsIHdheSAtIHdlJ2xsIG5ldmVyIGFjdHVhbGx5IGNhbGwgYSByZW5kZXIgb3Igc2V0dGVyIG1ldGhvZCBvbiB0aGVtLiBXZSdsbCBqdXN0IGxvb3AgdGhyb3VnaCB0aGVtIGluIHRoZSBwYXJlbnQgY29tcGxleCBzdHJpbmcgUHJvcFR3ZWVuJ3MgcmVuZGVyIG1ldGhvZC5cblxuXG4gICAgICAgIHB0Ll9wdCA9IHtcbiAgICAgICAgICBfbmV4dDogcHQuX3B0LFxuICAgICAgICAgIHA6IGNodW5rIHx8IG1hdGNoSW5kZXggPT09IDEgPyBjaHVuayA6IFwiLFwiLFxuICAgICAgICAgIC8vbm90ZTogU1ZHIHNwZWMgYWxsb3dzIG9taXNzaW9uIG9mIGNvbW1hL3NwYWNlIHdoZW4gYSBuZWdhdGl2ZSBzaWduIGlzIHdlZGdlZCBiZXR3ZWVuIHR3byBudW1iZXJzLCBsaWtlIDIuNS01LjMgaW5zdGVhZCBvZiAyLjUsLTUuMyBidXQgd2hlbiB0d2VlbmluZywgdGhlIG5lZ2F0aXZlIHZhbHVlIG1heSBzd2l0Y2ggdG8gcG9zaXRpdmUsIHNvIHdlIGluc2VydCB0aGUgY29tbWEganVzdCBpbiBjYXNlLlxuICAgICAgICAgIHM6IHN0YXJ0TnVtLFxuICAgICAgICAgIGM6IGVuZE51bSAtIHN0YXJ0TnVtLFxuICAgICAgICAgIG06IGNvbG9yICYmIGNvbG9yIDwgNCB8fCBwcm9wID09PSBcInpJbmRleFwiID8gTWF0aC5yb3VuZCA6IDBcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBwdC5jID0gaW5kZXggPCBlbmQubGVuZ3RoID8gZW5kLnN1YnN0cmluZyhpbmRleCwgZW5kLmxlbmd0aCkgOiBcIlwiOyAvL3dlIHVzZSB0aGUgXCJjXCIgb2YgdGhlIFByb3BUd2VlbiB0byBzdG9yZSB0aGUgZmluYWwgcGFydCBvZiB0aGUgc3RyaW5nIChhZnRlciB0aGUgbGFzdCBudW1iZXIpXG4gIH0gZWxzZSB7XG4gICAgcHQuciA9IHByb3AgPT09IFwiZGlzcGxheVwiICYmIGVuZCA9PT0gXCJub25lXCIgPyBfcmVuZGVyTm9uVHdlZW5pbmdWYWx1ZU9ubHlBdEVuZCA6IF9yZW5kZXJOb25Ud2VlbmluZ1ZhbHVlO1xuICB9XG5cbiAgX3JlbEV4cC50ZXN0KGVuZCkgJiYgKHB0LmUgPSAwKTsgLy9pZiB0aGUgZW5kIHN0cmluZyBjb250YWlucyByZWxhdGl2ZSB2YWx1ZXMgb3IgZHluYW1pYyByYW5kb20oLi4uKSB2YWx1ZXMsIGRlbGV0ZSB0aGUgZW5kIGl0IHNvIHRoYXQgb24gdGhlIGZpbmFsIHJlbmRlciB3ZSBkb24ndCBhY3R1YWxseSBzZXQgaXQgdG8gdGhlIHN0cmluZyB3aXRoICs9IG9yIC09IGNoYXJhY3RlcnMgKGZvcmNlcyBpdCB0byB1c2UgdGhlIGNhbGN1bGF0ZWQgdmFsdWUpLlxuXG4gIHRoaXMuX3B0ID0gcHQ7IC8vc3RhcnQgdGhlIGxpbmtlZCBsaXN0IHdpdGggdGhpcyBuZXcgUHJvcFR3ZWVuLiBSZW1lbWJlciwgd2UgY2FsbCBfdHdlZW5Db21wbGV4Q1NTU3RyaW5nLmNhbGwocGx1Z2luSW5zdGFuY2UuLi4pIHRvIGVuc3VyZSB0aGF0IGl0J3Mgc2NvcGVkIHByb3Blcmx5LiBXZSBtYXkgY2FsbCBpdCBmcm9tIHdpdGhpbiBhbm90aGVyIHBsdWdpbiB0b28sIHRodXMgXCJ0aGlzXCIgd291bGQgcmVmZXIgdG8gdGhlIHBsdWdpbi5cblxuICByZXR1cm4gcHQ7XG59LFxuICAgIF9rZXl3b3JkVG9QZXJjZW50ID0ge1xuICB0b3A6IFwiMCVcIixcbiAgYm90dG9tOiBcIjEwMCVcIixcbiAgbGVmdDogXCIwJVwiLFxuICByaWdodDogXCIxMDAlXCIsXG4gIGNlbnRlcjogXCI1MCVcIlxufSxcbiAgICBfY29udmVydEtleXdvcmRzVG9QZXJjZW50YWdlcyA9IGZ1bmN0aW9uIF9jb252ZXJ0S2V5d29yZHNUb1BlcmNlbnRhZ2VzKHZhbHVlKSB7XG4gIHZhciBzcGxpdCA9IHZhbHVlLnNwbGl0KFwiIFwiKSxcbiAgICAgIHggPSBzcGxpdFswXSxcbiAgICAgIHkgPSBzcGxpdFsxXSB8fCBcIjUwJVwiO1xuXG4gIGlmICh4ID09PSBcInRvcFwiIHx8IHggPT09IFwiYm90dG9tXCIgfHwgeSA9PT0gXCJsZWZ0XCIgfHwgeSA9PT0gXCJyaWdodFwiKSB7XG4gICAgLy90aGUgdXNlciBwcm92aWRlZCB0aGVtIGluIHRoZSB3cm9uZyBvcmRlciwgc28gZmxpcCB0aGVtXG4gICAgdmFsdWUgPSB4O1xuICAgIHggPSB5O1xuICAgIHkgPSB2YWx1ZTtcbiAgfVxuXG4gIHNwbGl0WzBdID0gX2tleXdvcmRUb1BlcmNlbnRbeF0gfHwgeDtcbiAgc3BsaXRbMV0gPSBfa2V5d29yZFRvUGVyY2VudFt5XSB8fCB5O1xuICByZXR1cm4gc3BsaXQuam9pbihcIiBcIik7XG59LFxuICAgIF9yZW5kZXJDbGVhclByb3BzID0gZnVuY3Rpb24gX3JlbmRlckNsZWFyUHJvcHMocmF0aW8sIGRhdGEpIHtcbiAgaWYgKGRhdGEudHdlZW4gJiYgZGF0YS50d2Vlbi5fdGltZSA9PT0gZGF0YS50d2Vlbi5fZHVyKSB7XG4gICAgdmFyIHRhcmdldCA9IGRhdGEudCxcbiAgICAgICAgc3R5bGUgPSB0YXJnZXQuc3R5bGUsXG4gICAgICAgIHByb3BzID0gZGF0YS51LFxuICAgICAgICBjYWNoZSA9IHRhcmdldC5fZ3NhcCxcbiAgICAgICAgcHJvcCxcbiAgICAgICAgY2xlYXJUcmFuc2Zvcm1zLFxuICAgICAgICBpO1xuXG4gICAgaWYgKHByb3BzID09PSBcImFsbFwiIHx8IHByb3BzID09PSB0cnVlKSB7XG4gICAgICBzdHlsZS5jc3NUZXh0ID0gXCJcIjtcbiAgICAgIGNsZWFyVHJhbnNmb3JtcyA9IDE7XG4gICAgfSBlbHNlIHtcbiAgICAgIHByb3BzID0gcHJvcHMuc3BsaXQoXCIsXCIpO1xuICAgICAgaSA9IHByb3BzLmxlbmd0aDtcblxuICAgICAgd2hpbGUgKC0taSA+IC0xKSB7XG4gICAgICAgIHByb3AgPSBwcm9wc1tpXTtcblxuICAgICAgICBpZiAoX3RyYW5zZm9ybVByb3BzW3Byb3BdKSB7XG4gICAgICAgICAgY2xlYXJUcmFuc2Zvcm1zID0gMTtcbiAgICAgICAgICBwcm9wID0gcHJvcCA9PT0gXCJ0cmFuc2Zvcm1PcmlnaW5cIiA/IF90cmFuc2Zvcm1PcmlnaW5Qcm9wIDogX3RyYW5zZm9ybVByb3A7XG4gICAgICAgIH1cblxuICAgICAgICBfcmVtb3ZlUHJvcGVydHkodGFyZ2V0LCBwcm9wKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoY2xlYXJUcmFuc2Zvcm1zKSB7XG4gICAgICBfcmVtb3ZlUHJvcGVydHkodGFyZ2V0LCBfdHJhbnNmb3JtUHJvcCk7XG5cbiAgICAgIGlmIChjYWNoZSkge1xuICAgICAgICBjYWNoZS5zdmcgJiYgdGFyZ2V0LnJlbW92ZUF0dHJpYnV0ZShcInRyYW5zZm9ybVwiKTtcbiAgICAgICAgc3R5bGUuc2NhbGUgPSBzdHlsZS5yb3RhdGUgPSBzdHlsZS50cmFuc2xhdGUgPSBcIm5vbmVcIjtcblxuICAgICAgICBfcGFyc2VUcmFuc2Zvcm0odGFyZ2V0LCAxKTsgLy8gZm9yY2UgYWxsIHRoZSBjYWNoZWQgdmFsdWVzIGJhY2sgdG8gXCJub3JtYWxcIi9pZGVudGl0eSwgb3RoZXJ3aXNlIGlmIHRoZXJlJ3MgYW5vdGhlciB0d2VlbiB0aGF0J3MgYWxyZWFkeSBzZXQgdG8gcmVuZGVyIHRyYW5zZm9ybXMgb24gdGhpcyBlbGVtZW50LCBpdCBjb3VsZCBkaXNwbGF5IHRoZSB3cm9uZyB2YWx1ZXMuXG5cblxuICAgICAgICBjYWNoZS51bmNhY2hlID0gMTtcblxuICAgICAgICBfcmVtb3ZlSW5kZXBlbmRlbnRUcmFuc2Zvcm1zKHN0eWxlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn0sXG4gICAgLy8gbm90ZTogc3BlY2lhbFByb3BzIHNob3VsZCByZXR1cm4gMSBpZiAoYW5kIG9ubHkgaWYpIHRoZXkgaGF2ZSBhIG5vbi16ZXJvIHByaW9yaXR5LiBJdCBpbmRpY2F0ZXMgd2UgbmVlZCB0byBzb3J0IHRoZSBsaW5rZWQgbGlzdC5cbl9zcGVjaWFsUHJvcHMgPSB7XG4gIGNsZWFyUHJvcHM6IGZ1bmN0aW9uIGNsZWFyUHJvcHMocGx1Z2luLCB0YXJnZXQsIHByb3BlcnR5LCBlbmRWYWx1ZSwgdHdlZW4pIHtcbiAgICBpZiAodHdlZW4uZGF0YSAhPT0gXCJpc0Zyb21TdGFydFwiKSB7XG4gICAgICB2YXIgcHQgPSBwbHVnaW4uX3B0ID0gbmV3IFByb3BUd2VlbihwbHVnaW4uX3B0LCB0YXJnZXQsIHByb3BlcnR5LCAwLCAwLCBfcmVuZGVyQ2xlYXJQcm9wcyk7XG4gICAgICBwdC51ID0gZW5kVmFsdWU7XG4gICAgICBwdC5wciA9IC0xMDtcbiAgICAgIHB0LnR3ZWVuID0gdHdlZW47XG5cbiAgICAgIHBsdWdpbi5fcHJvcHMucHVzaChwcm9wZXJ0eSk7XG5cbiAgICAgIHJldHVybiAxO1xuICAgIH1cbiAgfVxuICAvKiBjbGFzc05hbWUgZmVhdHVyZSAoYWJvdXQgMC40a2IgZ3ppcHBlZCkuXG4gICwgY2xhc3NOYW1lKHBsdWdpbiwgdGFyZ2V0LCBwcm9wZXJ0eSwgZW5kVmFsdWUsIHR3ZWVuKSB7XG4gIFx0bGV0IF9yZW5kZXJDbGFzc05hbWUgPSAocmF0aW8sIGRhdGEpID0+IHtcbiAgXHRcdFx0ZGF0YS5jc3MucmVuZGVyKHJhdGlvLCBkYXRhLmNzcyk7XG4gIFx0XHRcdGlmICghcmF0aW8gfHwgcmF0aW8gPT09IDEpIHtcbiAgXHRcdFx0XHRsZXQgaW5saW5lID0gZGF0YS5ybXYsXG4gIFx0XHRcdFx0XHR0YXJnZXQgPSBkYXRhLnQsXG4gIFx0XHRcdFx0XHRwO1xuICBcdFx0XHRcdHRhcmdldC5zZXRBdHRyaWJ1dGUoXCJjbGFzc1wiLCByYXRpbyA/IGRhdGEuZSA6IGRhdGEuYik7XG4gIFx0XHRcdFx0Zm9yIChwIGluIGlubGluZSkge1xuICBcdFx0XHRcdFx0X3JlbW92ZVByb3BlcnR5KHRhcmdldCwgcCk7XG4gIFx0XHRcdFx0fVxuICBcdFx0XHR9XG4gIFx0XHR9LFxuICBcdFx0X2dldEFsbFN0eWxlcyA9ICh0YXJnZXQpID0+IHtcbiAgXHRcdFx0bGV0IHN0eWxlcyA9IHt9LFxuICBcdFx0XHRcdGNvbXB1dGVkID0gZ2V0Q29tcHV0ZWRTdHlsZSh0YXJnZXQpLFxuICBcdFx0XHRcdHA7XG4gIFx0XHRcdGZvciAocCBpbiBjb21wdXRlZCkge1xuICBcdFx0XHRcdGlmIChpc05hTihwKSAmJiBwICE9PSBcImNzc1RleHRcIiAmJiBwICE9PSBcImxlbmd0aFwiKSB7XG4gIFx0XHRcdFx0XHRzdHlsZXNbcF0gPSBjb21wdXRlZFtwXTtcbiAgXHRcdFx0XHR9XG4gIFx0XHRcdH1cbiAgXHRcdFx0X3NldERlZmF1bHRzKHN0eWxlcywgX3BhcnNlVHJhbnNmb3JtKHRhcmdldCwgMSkpO1xuICBcdFx0XHRyZXR1cm4gc3R5bGVzO1xuICBcdFx0fSxcbiAgXHRcdHN0YXJ0Q2xhc3NMaXN0ID0gdGFyZ2V0LmdldEF0dHJpYnV0ZShcImNsYXNzXCIpLFxuICBcdFx0c3R5bGUgPSB0YXJnZXQuc3R5bGUsXG4gIFx0XHRjc3NUZXh0ID0gc3R5bGUuY3NzVGV4dCxcbiAgXHRcdGNhY2hlID0gdGFyZ2V0Ll9nc2FwLFxuICBcdFx0Y2xhc3NQVCA9IGNhY2hlLmNsYXNzUFQsXG4gIFx0XHRpbmxpbmVUb1JlbW92ZUF0RW5kID0ge30sXG4gIFx0XHRkYXRhID0ge3Q6dGFyZ2V0LCBwbHVnaW46cGx1Z2luLCBybXY6aW5saW5lVG9SZW1vdmVBdEVuZCwgYjpzdGFydENsYXNzTGlzdCwgZTooZW5kVmFsdWUuY2hhckF0KDEpICE9PSBcIj1cIikgPyBlbmRWYWx1ZSA6IHN0YXJ0Q2xhc3NMaXN0LnJlcGxhY2UobmV3IFJlZ0V4cChcIig/OlxcXFxzfF4pXCIgKyBlbmRWYWx1ZS5zdWJzdHIoMikgKyBcIig/IVtcXFxcdy1dKVwiKSwgXCJcIikgKyAoKGVuZFZhbHVlLmNoYXJBdCgwKSA9PT0gXCIrXCIpID8gXCIgXCIgKyBlbmRWYWx1ZS5zdWJzdHIoMikgOiBcIlwiKX0sXG4gIFx0XHRjaGFuZ2luZ1ZhcnMgPSB7fSxcbiAgXHRcdHN0YXJ0VmFycyA9IF9nZXRBbGxTdHlsZXModGFyZ2V0KSxcbiAgXHRcdHRyYW5zZm9ybVJlbGF0ZWQgPSAvKHRyYW5zZm9ybXxwZXJzcGVjdGl2ZSkvaSxcbiAgXHRcdGVuZFZhcnMsIHA7XG4gIFx0aWYgKGNsYXNzUFQpIHtcbiAgXHRcdGNsYXNzUFQucigxLCBjbGFzc1BULmQpO1xuICBcdFx0X3JlbW92ZUxpbmtlZExpc3RJdGVtKGNsYXNzUFQuZC5wbHVnaW4sIGNsYXNzUFQsIFwiX3B0XCIpO1xuICBcdH1cbiAgXHR0YXJnZXQuc2V0QXR0cmlidXRlKFwiY2xhc3NcIiwgZGF0YS5lKTtcbiAgXHRlbmRWYXJzID0gX2dldEFsbFN0eWxlcyh0YXJnZXQsIHRydWUpO1xuICBcdHRhcmdldC5zZXRBdHRyaWJ1dGUoXCJjbGFzc1wiLCBzdGFydENsYXNzTGlzdCk7XG4gIFx0Zm9yIChwIGluIGVuZFZhcnMpIHtcbiAgXHRcdGlmIChlbmRWYXJzW3BdICE9PSBzdGFydFZhcnNbcF0gJiYgIXRyYW5zZm9ybVJlbGF0ZWQudGVzdChwKSkge1xuICBcdFx0XHRjaGFuZ2luZ1ZhcnNbcF0gPSBlbmRWYXJzW3BdO1xuICBcdFx0XHRpZiAoIXN0eWxlW3BdICYmIHN0eWxlW3BdICE9PSBcIjBcIikge1xuICBcdFx0XHRcdGlubGluZVRvUmVtb3ZlQXRFbmRbcF0gPSAxO1xuICBcdFx0XHR9XG4gIFx0XHR9XG4gIFx0fVxuICBcdGNhY2hlLmNsYXNzUFQgPSBwbHVnaW4uX3B0ID0gbmV3IFByb3BUd2VlbihwbHVnaW4uX3B0LCB0YXJnZXQsIFwiY2xhc3NOYW1lXCIsIDAsIDAsIF9yZW5kZXJDbGFzc05hbWUsIGRhdGEsIDAsIC0xMSk7XG4gIFx0aWYgKHN0eWxlLmNzc1RleHQgIT09IGNzc1RleHQpIHsgLy9vbmx5IGFwcGx5IGlmIHRoaW5ncyBjaGFuZ2UuIE90aGVyd2lzZSwgaW4gY2FzZXMgbGlrZSBhIGJhY2tncm91bmQtaW1hZ2UgdGhhdCdzIHB1bGxlZCBkeW5hbWljYWxseSwgaXQgY291bGQgY2F1c2UgYSByZWZyZXNoLiBTZWUgaHR0cHM6Ly9nc2FwLmNvbS9mb3J1bXMvdG9waWMvMjAzNjgtcG9zc2libGUtZ3NhcC1idWctc3dpdGNoaW5nLWNsYXNzbmFtZXMtaW4tY2hyb21lLy5cbiAgXHRcdHN0eWxlLmNzc1RleHQgPSBjc3NUZXh0OyAvL3dlIHJlY29yZGVkIGNzc1RleHQgYmVmb3JlIHdlIHN3YXBwZWQgY2xhc3NlcyBhbmQgcmFuIF9nZXRBbGxTdHlsZXMoKSBiZWNhdXNlIGluIGNhc2VzIHdoZW4gYSBjbGFzc05hbWUgdHdlZW4gaXMgb3ZlcndyaXR0ZW4sIHdlIHJlbW92ZSBhbGwgdGhlIHJlbGF0ZWQgdHdlZW5pbmcgcHJvcGVydGllcyBmcm9tIHRoYXQgY2xhc3MgY2hhbmdlIChvdGhlcndpc2UgY2xhc3Mtc3BlY2lmaWMgc3R1ZmYgY2FuJ3Qgb3ZlcnJpZGUgcHJvcGVydGllcyB3ZSd2ZSBkaXJlY3RseSBzZXQgb24gdGhlIHRhcmdldCdzIHN0eWxlIG9iamVjdCBkdWUgdG8gc3BlY2lmaWNpdHkpLlxuICBcdH1cbiAgXHRfcGFyc2VUcmFuc2Zvcm0odGFyZ2V0LCB0cnVlKTsgLy90byBjbGVhciB0aGUgY2FjaGluZyBvZiB0cmFuc2Zvcm1zXG4gIFx0ZGF0YS5jc3MgPSBuZXcgZ3NhcC5wbHVnaW5zLmNzcygpO1xuICBcdGRhdGEuY3NzLmluaXQodGFyZ2V0LCBjaGFuZ2luZ1ZhcnMsIHR3ZWVuKTtcbiAgXHRwbHVnaW4uX3Byb3BzLnB1c2goLi4uZGF0YS5jc3MuX3Byb3BzKTtcbiAgXHRyZXR1cm4gMTtcbiAgfVxuICAqL1xuXG59LFxuXG4vKlxuICogLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiAqIFRSQU5TRk9STVNcbiAqIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gKi9cbl9pZGVudGl0eTJETWF0cml4ID0gWzEsIDAsIDAsIDEsIDAsIDBdLFxuICAgIF9yb3RhdGlvbmFsUHJvcGVydGllcyA9IHt9LFxuICAgIF9pc051bGxUcmFuc2Zvcm0gPSBmdW5jdGlvbiBfaXNOdWxsVHJhbnNmb3JtKHZhbHVlKSB7XG4gIHJldHVybiB2YWx1ZSA9PT0gXCJtYXRyaXgoMSwgMCwgMCwgMSwgMCwgMClcIiB8fCB2YWx1ZSA9PT0gXCJub25lXCIgfHwgIXZhbHVlO1xufSxcbiAgICBfZ2V0Q29tcHV0ZWRUcmFuc2Zvcm1NYXRyaXhBc0FycmF5ID0gZnVuY3Rpb24gX2dldENvbXB1dGVkVHJhbnNmb3JtTWF0cml4QXNBcnJheSh0YXJnZXQpIHtcbiAgdmFyIG1hdHJpeFN0cmluZyA9IF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgX3RyYW5zZm9ybVByb3ApO1xuXG4gIHJldHVybiBfaXNOdWxsVHJhbnNmb3JtKG1hdHJpeFN0cmluZykgPyBfaWRlbnRpdHkyRE1hdHJpeCA6IG1hdHJpeFN0cmluZy5zdWJzdHIoNykubWF0Y2goX251bUV4cCkubWFwKF9yb3VuZCk7XG59LFxuICAgIF9nZXRNYXRyaXggPSBmdW5jdGlvbiBfZ2V0TWF0cml4KHRhcmdldCwgZm9yY2UyRCkge1xuICB2YXIgY2FjaGUgPSB0YXJnZXQuX2dzYXAgfHwgX2dldENhY2hlKHRhcmdldCksXG4gICAgICBzdHlsZSA9IHRhcmdldC5zdHlsZSxcbiAgICAgIG1hdHJpeCA9IF9nZXRDb21wdXRlZFRyYW5zZm9ybU1hdHJpeEFzQXJyYXkodGFyZ2V0KSxcbiAgICAgIHBhcmVudCxcbiAgICAgIG5leHRTaWJsaW5nLFxuICAgICAgdGVtcCxcbiAgICAgIGFkZGVkVG9ET007XG5cbiAgaWYgKGNhY2hlLnN2ZyAmJiB0YXJnZXQuZ2V0QXR0cmlidXRlKFwidHJhbnNmb3JtXCIpKSB7XG4gICAgdGVtcCA9IHRhcmdldC50cmFuc2Zvcm0uYmFzZVZhbC5jb25zb2xpZGF0ZSgpLm1hdHJpeDsgLy9lbnN1cmVzIHRoYXQgZXZlbiBjb21wbGV4IHZhbHVlcyBsaWtlIFwidHJhbnNsYXRlKDUwLDYwKSByb3RhdGUoMTM1LDAsMClcIiBhcmUgcGFyc2VkIGJlY2F1c2UgaXQgbWFzaGVzIGl0IGludG8gYSBtYXRyaXguXG5cbiAgICBtYXRyaXggPSBbdGVtcC5hLCB0ZW1wLmIsIHRlbXAuYywgdGVtcC5kLCB0ZW1wLmUsIHRlbXAuZl07XG4gICAgcmV0dXJuIG1hdHJpeC5qb2luKFwiLFwiKSA9PT0gXCIxLDAsMCwxLDAsMFwiID8gX2lkZW50aXR5MkRNYXRyaXggOiBtYXRyaXg7XG4gIH0gZWxzZSBpZiAobWF0cml4ID09PSBfaWRlbnRpdHkyRE1hdHJpeCAmJiAhdGFyZ2V0Lm9mZnNldFBhcmVudCAmJiB0YXJnZXQgIT09IF9kb2NFbGVtZW50ICYmICFjYWNoZS5zdmcpIHtcbiAgICAvL25vdGU6IGlmIG9mZnNldFBhcmVudCBpcyBudWxsLCB0aGF0IG1lYW5zIHRoZSBlbGVtZW50IGlzbid0IGluIHRoZSBub3JtYWwgZG9jdW1lbnQgZmxvdywgbGlrZSBpZiBpdCBoYXMgZGlzcGxheTpub25lIG9yIG9uZSBvZiBpdHMgYW5jZXN0b3JzIGhhcyBkaXNwbGF5Om5vbmUpLiBGaXJlZm94IHJldHVybnMgbnVsbCBmb3IgZ2V0Q29tcHV0ZWRTdHlsZSgpIGlmIHRoZSBlbGVtZW50IGlzIGluIGFuIGlmcmFtZSB0aGF0IGhhcyBkaXNwbGF5Om5vbmUuIGh0dHBzOi8vYnVnemlsbGEubW96aWxsYS5vcmcvc2hvd19idWcuY2dpP2lkPTU0ODM5N1xuICAgIC8vYnJvd3NlcnMgZG9uJ3QgcmVwb3J0IHRyYW5zZm9ybXMgYWNjdXJhdGVseSB1bmxlc3MgdGhlIGVsZW1lbnQgaXMgaW4gdGhlIERPTSBhbmQgaGFzIGEgZGlzcGxheSB2YWx1ZSB0aGF0J3Mgbm90IFwibm9uZVwiLiBGaXJlZm94IGFuZCBNaWNyb3NvZnQgYnJvd3NlcnMgaGF2ZSBhIHBhcnRpYWwgYnVnIHdoZXJlIHRoZXknbGwgcmVwb3J0IHRyYW5zZm9ybXMgZXZlbiBpZiBkaXNwbGF5Om5vbmUgQlVUIG5vdCBhbnkgcGVyY2VudGFnZS1iYXNlZCB2YWx1ZXMgbGlrZSB0cmFuc2xhdGUoLTUwJSwgOHB4KSB3aWxsIGJlIHJlcG9ydGVkIGFzIGlmIGl0J3MgdHJhbnNsYXRlKDAsIDhweCkuXG4gICAgdGVtcCA9IHN0eWxlLmRpc3BsYXk7XG4gICAgc3R5bGUuZGlzcGxheSA9IFwiYmxvY2tcIjtcbiAgICBwYXJlbnQgPSB0YXJnZXQucGFyZW50Tm9kZTtcblxuICAgIGlmICghcGFyZW50IHx8ICF0YXJnZXQub2Zmc2V0UGFyZW50ICYmICF0YXJnZXQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkud2lkdGgpIHtcbiAgICAgIC8vIG5vdGU6IGluIDMuMy4wIHdlIHN3aXRjaGVkIHRhcmdldC5vZmZzZXRQYXJlbnQgdG8gX2RvYy5ib2R5LmNvbnRhaW5zKHRhcmdldCkgdG8gYXZvaWQgW3NvbWV0aW1lcyB1bm5lY2Vzc2FyeV0gTXV0YXRpb25PYnNlcnZlciBjYWxscyBidXQgdGhhdCB3YXNuJ3QgYWRlcXVhdGUgYmVjYXVzZSB0aGVyZSBhcmUgZWRnZSBjYXNlcyB3aGVyZSBuZXN0ZWQgcG9zaXRpb246IGZpeGVkIGVsZW1lbnRzIG5lZWQgdG8gZ2V0IHJlcGFyZW50ZWQgdG8gYWNjdXJhdGVseSBzZW5zZSB0cmFuc2Zvcm1zLiBTZWUgaHR0cHM6Ly9naXRodWIuY29tL2dyZWVuc29jay9HU0FQL2lzc3Vlcy8zODggYW5kIGh0dHBzOi8vZ2l0aHViLmNvbS9ncmVlbnNvY2svR1NBUC9pc3N1ZXMvMzc1LiBOb3RlOiBwb3NpdGlvbjogZml4ZWQgZWxlbWVudHMgcmVwb3J0IGEgbnVsbCBvZmZzZXRQYXJlbnQgYnV0IHRoZXkgY291bGQgYWxzbyBiZSBpbnZpc2libGUgYmVjYXVzZSB0aGV5J3JlIGluIGFuIGFuY2VzdG9yIHdpdGggZGlzcGxheTogbm9uZSwgc28gd2UgY2hlY2sgZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkuIFdlIG9ubHkgd2FudCB0byBhbHRlciB0aGUgRE9NIGlmIHdlIGFic29sdXRlbHkgaGF2ZSB0byBiZWNhdXNlIGl0IGNhbiBjYXVzZSBpZnJhbWUgY29udGVudCB0byByZWxvYWQsIGxpa2UgYSBWaW1lbyB2aWRlby5cbiAgICAgIGFkZGVkVG9ET00gPSAxOyAvL2ZsYWdcblxuICAgICAgbmV4dFNpYmxpbmcgPSB0YXJnZXQubmV4dEVsZW1lbnRTaWJsaW5nO1xuXG4gICAgICBfZG9jRWxlbWVudC5hcHBlbmRDaGlsZCh0YXJnZXQpOyAvL3dlIG11c3QgYWRkIGl0IHRvIHRoZSBET00gaW4gb3JkZXIgdG8gZ2V0IHZhbHVlcyBwcm9wZXJseVxuXG4gICAgfVxuXG4gICAgbWF0cml4ID0gX2dldENvbXB1dGVkVHJhbnNmb3JtTWF0cml4QXNBcnJheSh0YXJnZXQpO1xuICAgIHRlbXAgPyBzdHlsZS5kaXNwbGF5ID0gdGVtcCA6IF9yZW1vdmVQcm9wZXJ0eSh0YXJnZXQsIFwiZGlzcGxheVwiKTtcblxuICAgIGlmIChhZGRlZFRvRE9NKSB7XG4gICAgICBuZXh0U2libGluZyA/IHBhcmVudC5pbnNlcnRCZWZvcmUodGFyZ2V0LCBuZXh0U2libGluZykgOiBwYXJlbnQgPyBwYXJlbnQuYXBwZW5kQ2hpbGQodGFyZ2V0KSA6IF9kb2NFbGVtZW50LnJlbW92ZUNoaWxkKHRhcmdldCk7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIGZvcmNlMkQgJiYgbWF0cml4Lmxlbmd0aCA+IDYgPyBbbWF0cml4WzBdLCBtYXRyaXhbMV0sIG1hdHJpeFs0XSwgbWF0cml4WzVdLCBtYXRyaXhbMTJdLCBtYXRyaXhbMTNdXSA6IG1hdHJpeDtcbn0sXG4gICAgX2FwcGx5U1ZHT3JpZ2luID0gZnVuY3Rpb24gX2FwcGx5U1ZHT3JpZ2luKHRhcmdldCwgb3JpZ2luLCBvcmlnaW5Jc0Fic29sdXRlLCBzbW9vdGgsIG1hdHJpeEFycmF5LCBwbHVnaW5Ub0FkZFByb3BUd2VlbnNUbykge1xuICB2YXIgY2FjaGUgPSB0YXJnZXQuX2dzYXAsXG4gICAgICBtYXRyaXggPSBtYXRyaXhBcnJheSB8fCBfZ2V0TWF0cml4KHRhcmdldCwgdHJ1ZSksXG4gICAgICB4T3JpZ2luT2xkID0gY2FjaGUueE9yaWdpbiB8fCAwLFxuICAgICAgeU9yaWdpbk9sZCA9IGNhY2hlLnlPcmlnaW4gfHwgMCxcbiAgICAgIHhPZmZzZXRPbGQgPSBjYWNoZS54T2Zmc2V0IHx8IDAsXG4gICAgICB5T2Zmc2V0T2xkID0gY2FjaGUueU9mZnNldCB8fCAwLFxuICAgICAgYSA9IG1hdHJpeFswXSxcbiAgICAgIGIgPSBtYXRyaXhbMV0sXG4gICAgICBjID0gbWF0cml4WzJdLFxuICAgICAgZCA9IG1hdHJpeFszXSxcbiAgICAgIHR4ID0gbWF0cml4WzRdLFxuICAgICAgdHkgPSBtYXRyaXhbNV0sXG4gICAgICBvcmlnaW5TcGxpdCA9IG9yaWdpbi5zcGxpdChcIiBcIiksXG4gICAgICB4T3JpZ2luID0gcGFyc2VGbG9hdChvcmlnaW5TcGxpdFswXSkgfHwgMCxcbiAgICAgIHlPcmlnaW4gPSBwYXJzZUZsb2F0KG9yaWdpblNwbGl0WzFdKSB8fCAwLFxuICAgICAgYm91bmRzLFxuICAgICAgZGV0ZXJtaW5hbnQsXG4gICAgICB4LFxuICAgICAgeTtcblxuICBpZiAoIW9yaWdpbklzQWJzb2x1dGUpIHtcbiAgICBib3VuZHMgPSBfZ2V0QkJveCh0YXJnZXQpO1xuICAgIHhPcmlnaW4gPSBib3VuZHMueCArICh+b3JpZ2luU3BsaXRbMF0uaW5kZXhPZihcIiVcIikgPyB4T3JpZ2luIC8gMTAwICogYm91bmRzLndpZHRoIDogeE9yaWdpbik7XG4gICAgeU9yaWdpbiA9IGJvdW5kcy55ICsgKH4ob3JpZ2luU3BsaXRbMV0gfHwgb3JpZ2luU3BsaXRbMF0pLmluZGV4T2YoXCIlXCIpID8geU9yaWdpbiAvIDEwMCAqIGJvdW5kcy5oZWlnaHQgOiB5T3JpZ2luKTsgLy8gaWYgKCEoXCJ4T3JpZ2luXCIgaW4gY2FjaGUpICYmICh4T3JpZ2luIHx8IHlPcmlnaW4pKSB7IC8vIGFkZGVkIGluIDMuMTIuMywgcmV2ZXJ0ZWQgaW4gMy4xMi40OyByZXF1aXJlcyBtb3JlIGV4cGxvcmF0aW9uXG4gICAgLy8gXHR4T3JpZ2luIC09IGJvdW5kcy54O1xuICAgIC8vIFx0eU9yaWdpbiAtPSBib3VuZHMueTtcbiAgICAvLyB9XG4gIH0gZWxzZSBpZiAobWF0cml4ICE9PSBfaWRlbnRpdHkyRE1hdHJpeCAmJiAoZGV0ZXJtaW5hbnQgPSBhICogZCAtIGIgKiBjKSkge1xuICAgIC8vaWYgaXQncyB6ZXJvIChsaWtlIGlmIHNjYWxlWCBhbmQgc2NhbGVZIGFyZSB6ZXJvKSwgc2tpcCBpdCB0byBhdm9pZCBlcnJvcnMgd2l0aCBkaXZpZGluZyBieSB6ZXJvLlxuICAgIHggPSB4T3JpZ2luICogKGQgLyBkZXRlcm1pbmFudCkgKyB5T3JpZ2luICogKC1jIC8gZGV0ZXJtaW5hbnQpICsgKGMgKiB0eSAtIGQgKiB0eCkgLyBkZXRlcm1pbmFudDtcbiAgICB5ID0geE9yaWdpbiAqICgtYiAvIGRldGVybWluYW50KSArIHlPcmlnaW4gKiAoYSAvIGRldGVybWluYW50KSAtIChhICogdHkgLSBiICogdHgpIC8gZGV0ZXJtaW5hbnQ7XG4gICAgeE9yaWdpbiA9IHg7XG4gICAgeU9yaWdpbiA9IHk7IC8vIHRoZW9yeTogd2Ugb25seSBoYWQgdG8gZG8gdGhpcyBmb3Igc21vb3RoaW5nIGFuZCBpdCBhc3N1bWVzIHRoYXQgdGhlIHByZXZpb3VzIG9uZSB3YXMgbm90IG9yaWdpbklzQWJzb2x1dGUuXG4gIH1cblxuICBpZiAoc21vb3RoIHx8IHNtb290aCAhPT0gZmFsc2UgJiYgY2FjaGUuc21vb3RoKSB7XG4gICAgdHggPSB4T3JpZ2luIC0geE9yaWdpbk9sZDtcbiAgICB0eSA9IHlPcmlnaW4gLSB5T3JpZ2luT2xkO1xuICAgIGNhY2hlLnhPZmZzZXQgPSB4T2Zmc2V0T2xkICsgKHR4ICogYSArIHR5ICogYykgLSB0eDtcbiAgICBjYWNoZS55T2Zmc2V0ID0geU9mZnNldE9sZCArICh0eCAqIGIgKyB0eSAqIGQpIC0gdHk7XG4gIH0gZWxzZSB7XG4gICAgY2FjaGUueE9mZnNldCA9IGNhY2hlLnlPZmZzZXQgPSAwO1xuICB9XG5cbiAgY2FjaGUueE9yaWdpbiA9IHhPcmlnaW47XG4gIGNhY2hlLnlPcmlnaW4gPSB5T3JpZ2luO1xuICBjYWNoZS5zbW9vdGggPSAhIXNtb290aDtcbiAgY2FjaGUub3JpZ2luID0gb3JpZ2luO1xuICBjYWNoZS5vcmlnaW5Jc0Fic29sdXRlID0gISFvcmlnaW5Jc0Fic29sdXRlO1xuICB0YXJnZXQuc3R5bGVbX3RyYW5zZm9ybU9yaWdpblByb3BdID0gXCIwcHggMHB4XCI7IC8vb3RoZXJ3aXNlLCBpZiBzb21lb25lIHNldHMgIGFuIG9yaWdpbiB2aWEgQ1NTLCBpdCB3aWxsIGxpa2VseSBpbnRlcmZlcmUgd2l0aCB0aGUgU1ZHIHRyYW5zZm9ybSBhdHRyaWJ1dGUgb25lcyAoYmVjYXVzZSByZW1lbWJlciwgd2UncmUgYmFraW5nIHRoZSBvcmlnaW4gaW50byB0aGUgbWF0cml4KCkgdmFsdWUpLlxuXG4gIGlmIChwbHVnaW5Ub0FkZFByb3BUd2VlbnNUbykge1xuICAgIF9hZGROb25Ud2VlbmluZ1BUKHBsdWdpblRvQWRkUHJvcFR3ZWVuc1RvLCBjYWNoZSwgXCJ4T3JpZ2luXCIsIHhPcmlnaW5PbGQsIHhPcmlnaW4pO1xuXG4gICAgX2FkZE5vblR3ZWVuaW5nUFQocGx1Z2luVG9BZGRQcm9wVHdlZW5zVG8sIGNhY2hlLCBcInlPcmlnaW5cIiwgeU9yaWdpbk9sZCwgeU9yaWdpbik7XG5cbiAgICBfYWRkTm9uVHdlZW5pbmdQVChwbHVnaW5Ub0FkZFByb3BUd2VlbnNUbywgY2FjaGUsIFwieE9mZnNldFwiLCB4T2Zmc2V0T2xkLCBjYWNoZS54T2Zmc2V0KTtcblxuICAgIF9hZGROb25Ud2VlbmluZ1BUKHBsdWdpblRvQWRkUHJvcFR3ZWVuc1RvLCBjYWNoZSwgXCJ5T2Zmc2V0XCIsIHlPZmZzZXRPbGQsIGNhY2hlLnlPZmZzZXQpO1xuICB9XG5cbiAgdGFyZ2V0LnNldEF0dHJpYnV0ZShcImRhdGEtc3ZnLW9yaWdpblwiLCB4T3JpZ2luICsgXCIgXCIgKyB5T3JpZ2luKTtcbn0sXG4gICAgX3BhcnNlVHJhbnNmb3JtID0gZnVuY3Rpb24gX3BhcnNlVHJhbnNmb3JtKHRhcmdldCwgdW5jYWNoZSkge1xuICB2YXIgY2FjaGUgPSB0YXJnZXQuX2dzYXAgfHwgbmV3IEdTQ2FjaGUodGFyZ2V0KTtcblxuICBpZiAoXCJ4XCIgaW4gY2FjaGUgJiYgIXVuY2FjaGUgJiYgIWNhY2hlLnVuY2FjaGUpIHtcbiAgICByZXR1cm4gY2FjaGU7XG4gIH1cblxuICB2YXIgc3R5bGUgPSB0YXJnZXQuc3R5bGUsXG4gICAgICBpbnZlcnRlZFNjYWxlWCA9IGNhY2hlLnNjYWxlWCA8IDAsXG4gICAgICBweCA9IFwicHhcIixcbiAgICAgIGRlZyA9IFwiZGVnXCIsXG4gICAgICBjcyA9IGdldENvbXB1dGVkU3R5bGUodGFyZ2V0KSxcbiAgICAgIG9yaWdpbiA9IF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgX3RyYW5zZm9ybU9yaWdpblByb3ApIHx8IFwiMFwiLFxuICAgICAgeCxcbiAgICAgIHksXG4gICAgICB6LFxuICAgICAgc2NhbGVYLFxuICAgICAgc2NhbGVZLFxuICAgICAgcm90YXRpb24sXG4gICAgICByb3RhdGlvblgsXG4gICAgICByb3RhdGlvblksXG4gICAgICBza2V3WCxcbiAgICAgIHNrZXdZLFxuICAgICAgcGVyc3BlY3RpdmUsXG4gICAgICB4T3JpZ2luLFxuICAgICAgeU9yaWdpbixcbiAgICAgIG1hdHJpeCxcbiAgICAgIGFuZ2xlLFxuICAgICAgY29zLFxuICAgICAgc2luLFxuICAgICAgYSxcbiAgICAgIGIsXG4gICAgICBjLFxuICAgICAgZCxcbiAgICAgIGExMixcbiAgICAgIGEyMixcbiAgICAgIHQxLFxuICAgICAgdDIsXG4gICAgICB0MyxcbiAgICAgIGExMyxcbiAgICAgIGEyMyxcbiAgICAgIGEzMyxcbiAgICAgIGE0MixcbiAgICAgIGE0MyxcbiAgICAgIGEzMjtcbiAgeCA9IHkgPSB6ID0gcm90YXRpb24gPSByb3RhdGlvblggPSByb3RhdGlvblkgPSBza2V3WCA9IHNrZXdZID0gcGVyc3BlY3RpdmUgPSAwO1xuICBzY2FsZVggPSBzY2FsZVkgPSAxO1xuICBjYWNoZS5zdmcgPSAhISh0YXJnZXQuZ2V0Q1RNICYmIF9pc1NWRyh0YXJnZXQpKTtcblxuICBpZiAoY3MudHJhbnNsYXRlKSB7XG4gICAgLy8gYWNjb21tb2RhdGUgaW5kZXBlbmRlbnQgdHJhbnNmb3JtcyBieSBjb21iaW5pbmcgdGhlbSBpbnRvIG5vcm1hbCBvbmVzLlxuICAgIGlmIChjcy50cmFuc2xhdGUgIT09IFwibm9uZVwiIHx8IGNzLnNjYWxlICE9PSBcIm5vbmVcIiB8fCBjcy5yb3RhdGUgIT09IFwibm9uZVwiKSB7XG4gICAgICBzdHlsZVtfdHJhbnNmb3JtUHJvcF0gPSAoY3MudHJhbnNsYXRlICE9PSBcIm5vbmVcIiA/IFwidHJhbnNsYXRlM2QoXCIgKyAoY3MudHJhbnNsYXRlICsgXCIgMCAwXCIpLnNwbGl0KFwiIFwiKS5zbGljZSgwLCAzKS5qb2luKFwiLCBcIikgKyBcIikgXCIgOiBcIlwiKSArIChjcy5yb3RhdGUgIT09IFwibm9uZVwiID8gXCJyb3RhdGUoXCIgKyBjcy5yb3RhdGUgKyBcIikgXCIgOiBcIlwiKSArIChjcy5zY2FsZSAhPT0gXCJub25lXCIgPyBcInNjYWxlKFwiICsgY3Muc2NhbGUuc3BsaXQoXCIgXCIpLmpvaW4oXCIsXCIpICsgXCIpIFwiIDogXCJcIikgKyAoY3NbX3RyYW5zZm9ybVByb3BdICE9PSBcIm5vbmVcIiA/IGNzW190cmFuc2Zvcm1Qcm9wXSA6IFwiXCIpO1xuICAgIH1cblxuICAgIHN0eWxlLnNjYWxlID0gc3R5bGUucm90YXRlID0gc3R5bGUudHJhbnNsYXRlID0gXCJub25lXCI7XG4gIH1cblxuICBtYXRyaXggPSBfZ2V0TWF0cml4KHRhcmdldCwgY2FjaGUuc3ZnKTtcblxuICBpZiAoY2FjaGUuc3ZnKSB7XG4gICAgaWYgKGNhY2hlLnVuY2FjaGUpIHtcbiAgICAgIC8vIGlmIGNhY2hlLnVuY2FjaGUgaXMgdHJ1ZSAoYW5kIG1heWJlIGlmIG9yaWdpbiBpcyAwLDApLCB3ZSBuZWVkIHRvIHNldCBlbGVtZW50LnN0eWxlLnRyYW5zZm9ybU9yaWdpbiA9IChjYWNoZS54T3JpZ2luIC0gYmJveC54KSArIFwicHggXCIgKyAoY2FjaGUueU9yaWdpbiAtIGJib3gueSkgKyBcInB4XCIuIFByZXZpb3VzbHkgd2UgbGV0IHRoZSBkYXRhLXN2Zy1vcmlnaW4gc3RheSBpbnN0ZWFkLCBidXQgd2hlbiBpbnRyb2R1Y2luZyByZXZlcnQoKSwgaXQgY29tcGxpY2F0ZWQgdGhpbmdzLlxuICAgICAgdDIgPSB0YXJnZXQuZ2V0QkJveCgpO1xuICAgICAgb3JpZ2luID0gY2FjaGUueE9yaWdpbiAtIHQyLnggKyBcInB4IFwiICsgKGNhY2hlLnlPcmlnaW4gLSB0Mi55KSArIFwicHhcIjtcbiAgICAgIHQxID0gXCJcIjtcbiAgICB9IGVsc2Uge1xuICAgICAgdDEgPSAhdW5jYWNoZSAmJiB0YXJnZXQuZ2V0QXR0cmlidXRlKFwiZGF0YS1zdmctb3JpZ2luXCIpOyAvLyAgUmVtZW1iZXIsIHRvIHdvcmsgYXJvdW5kIGJyb3dzZXIgaW5jb25zaXN0ZW5jaWVzIHdlIGFsd2F5cyBmb3JjZSBTVkcgZWxlbWVudHMnIHRyYW5zZm9ybU9yaWdpbiB0byAwLDAgYW5kIG9mZnNldCB0aGUgdHJhbnNsYXRpb24gYWNjb3JkaW5nbHkuXG4gICAgfVxuXG4gICAgX2FwcGx5U1ZHT3JpZ2luKHRhcmdldCwgdDEgfHwgb3JpZ2luLCAhIXQxIHx8IGNhY2hlLm9yaWdpbklzQWJzb2x1dGUsIGNhY2hlLnNtb290aCAhPT0gZmFsc2UsIG1hdHJpeCk7XG4gIH1cblxuICB4T3JpZ2luID0gY2FjaGUueE9yaWdpbiB8fCAwO1xuICB5T3JpZ2luID0gY2FjaGUueU9yaWdpbiB8fCAwO1xuXG4gIGlmIChtYXRyaXggIT09IF9pZGVudGl0eTJETWF0cml4KSB7XG4gICAgYSA9IG1hdHJpeFswXTsgLy9hMTFcblxuICAgIGIgPSBtYXRyaXhbMV07IC8vYTIxXG5cbiAgICBjID0gbWF0cml4WzJdOyAvL2EzMVxuXG4gICAgZCA9IG1hdHJpeFszXTsgLy9hNDFcblxuICAgIHggPSBhMTIgPSBtYXRyaXhbNF07XG4gICAgeSA9IGEyMiA9IG1hdHJpeFs1XTsgLy8yRCBtYXRyaXhcblxuICAgIGlmIChtYXRyaXgubGVuZ3RoID09PSA2KSB7XG4gICAgICBzY2FsZVggPSBNYXRoLnNxcnQoYSAqIGEgKyBiICogYik7XG4gICAgICBzY2FsZVkgPSBNYXRoLnNxcnQoZCAqIGQgKyBjICogYyk7XG4gICAgICByb3RhdGlvbiA9IGEgfHwgYiA/IF9hdGFuMihiLCBhKSAqIF9SQUQyREVHIDogMDsgLy9ub3RlOiBpZiBzY2FsZVggaXMgMCwgd2UgY2Fubm90IGFjY3VyYXRlbHkgbWVhc3VyZSByb3RhdGlvbi4gU2FtZSBmb3Igc2tld1ggd2l0aCBhIHNjYWxlWSBvZiAwLiBUaGVyZWZvcmUsIHdlIGRlZmF1bHQgdG8gdGhlIHByZXZpb3VzbHkgcmVjb3JkZWQgdmFsdWUgKG9yIHplcm8gaWYgdGhhdCBkb2Vzbid0IGV4aXN0KS5cblxuICAgICAgc2tld1ggPSBjIHx8IGQgPyBfYXRhbjIoYywgZCkgKiBfUkFEMkRFRyArIHJvdGF0aW9uIDogMDtcbiAgICAgIHNrZXdYICYmIChzY2FsZVkgKj0gTWF0aC5hYnMoTWF0aC5jb3Moc2tld1ggKiBfREVHMlJBRCkpKTtcblxuICAgICAgaWYgKGNhY2hlLnN2Zykge1xuICAgICAgICB4IC09IHhPcmlnaW4gLSAoeE9yaWdpbiAqIGEgKyB5T3JpZ2luICogYyk7XG4gICAgICAgIHkgLT0geU9yaWdpbiAtICh4T3JpZ2luICogYiArIHlPcmlnaW4gKiBkKTtcbiAgICAgIH0gLy8zRCBtYXRyaXhcblxuICAgIH0gZWxzZSB7XG4gICAgICBhMzIgPSBtYXRyaXhbNl07XG4gICAgICBhNDIgPSBtYXRyaXhbN107XG4gICAgICBhMTMgPSBtYXRyaXhbOF07XG4gICAgICBhMjMgPSBtYXRyaXhbOV07XG4gICAgICBhMzMgPSBtYXRyaXhbMTBdO1xuICAgICAgYTQzID0gbWF0cml4WzExXTtcbiAgICAgIHggPSBtYXRyaXhbMTJdO1xuICAgICAgeSA9IG1hdHJpeFsxM107XG4gICAgICB6ID0gbWF0cml4WzE0XTtcbiAgICAgIGFuZ2xlID0gX2F0YW4yKGEzMiwgYTMzKTtcbiAgICAgIHJvdGF0aW9uWCA9IGFuZ2xlICogX1JBRDJERUc7IC8vcm90YXRpb25YXG5cbiAgICAgIGlmIChhbmdsZSkge1xuICAgICAgICBjb3MgPSBNYXRoLmNvcygtYW5nbGUpO1xuICAgICAgICBzaW4gPSBNYXRoLnNpbigtYW5nbGUpO1xuICAgICAgICB0MSA9IGExMiAqIGNvcyArIGExMyAqIHNpbjtcbiAgICAgICAgdDIgPSBhMjIgKiBjb3MgKyBhMjMgKiBzaW47XG4gICAgICAgIHQzID0gYTMyICogY29zICsgYTMzICogc2luO1xuICAgICAgICBhMTMgPSBhMTIgKiAtc2luICsgYTEzICogY29zO1xuICAgICAgICBhMjMgPSBhMjIgKiAtc2luICsgYTIzICogY29zO1xuICAgICAgICBhMzMgPSBhMzIgKiAtc2luICsgYTMzICogY29zO1xuICAgICAgICBhNDMgPSBhNDIgKiAtc2luICsgYTQzICogY29zO1xuICAgICAgICBhMTIgPSB0MTtcbiAgICAgICAgYTIyID0gdDI7XG4gICAgICAgIGEzMiA9IHQzO1xuICAgICAgfSAvL3JvdGF0aW9uWVxuXG5cbiAgICAgIGFuZ2xlID0gX2F0YW4yKC1jLCBhMzMpO1xuICAgICAgcm90YXRpb25ZID0gYW5nbGUgKiBfUkFEMkRFRztcblxuICAgICAgaWYgKGFuZ2xlKSB7XG4gICAgICAgIGNvcyA9IE1hdGguY29zKC1hbmdsZSk7XG4gICAgICAgIHNpbiA9IE1hdGguc2luKC1hbmdsZSk7XG4gICAgICAgIHQxID0gYSAqIGNvcyAtIGExMyAqIHNpbjtcbiAgICAgICAgdDIgPSBiICogY29zIC0gYTIzICogc2luO1xuICAgICAgICB0MyA9IGMgKiBjb3MgLSBhMzMgKiBzaW47XG4gICAgICAgIGE0MyA9IGQgKiBzaW4gKyBhNDMgKiBjb3M7XG4gICAgICAgIGEgPSB0MTtcbiAgICAgICAgYiA9IHQyO1xuICAgICAgICBjID0gdDM7XG4gICAgICB9IC8vcm90YXRpb25aXG5cblxuICAgICAgYW5nbGUgPSBfYXRhbjIoYiwgYSk7XG4gICAgICByb3RhdGlvbiA9IGFuZ2xlICogX1JBRDJERUc7XG5cbiAgICAgIGlmIChhbmdsZSkge1xuICAgICAgICBjb3MgPSBNYXRoLmNvcyhhbmdsZSk7XG4gICAgICAgIHNpbiA9IE1hdGguc2luKGFuZ2xlKTtcbiAgICAgICAgdDEgPSBhICogY29zICsgYiAqIHNpbjtcbiAgICAgICAgdDIgPSBhMTIgKiBjb3MgKyBhMjIgKiBzaW47XG4gICAgICAgIGIgPSBiICogY29zIC0gYSAqIHNpbjtcbiAgICAgICAgYTIyID0gYTIyICogY29zIC0gYTEyICogc2luO1xuICAgICAgICBhID0gdDE7XG4gICAgICAgIGExMiA9IHQyO1xuICAgICAgfVxuXG4gICAgICBpZiAocm90YXRpb25YICYmIE1hdGguYWJzKHJvdGF0aW9uWCkgKyBNYXRoLmFicyhyb3RhdGlvbikgPiAzNTkuOSkge1xuICAgICAgICAvL3doZW4gcm90YXRpb25ZIGlzIHNldCwgaXQgd2lsbCBvZnRlbiBiZSBwYXJzZWQgYXMgMTgwIGRlZ3JlZXMgZGlmZmVyZW50IHRoYW4gaXQgc2hvdWxkIGJlLCBhbmQgcm90YXRpb25YIGFuZCByb3RhdGlvbiBib3RoIGJlaW5nIDE4MCAoaXQgbG9va3MgdGhlIHNhbWUpLCBzbyB3ZSBhZGp1c3QgZm9yIHRoYXQgaGVyZS5cbiAgICAgICAgcm90YXRpb25YID0gcm90YXRpb24gPSAwO1xuICAgICAgICByb3RhdGlvblkgPSAxODAgLSByb3RhdGlvblk7XG4gICAgICB9XG5cbiAgICAgIHNjYWxlWCA9IF9yb3VuZChNYXRoLnNxcnQoYSAqIGEgKyBiICogYiArIGMgKiBjKSk7XG4gICAgICBzY2FsZVkgPSBfcm91bmQoTWF0aC5zcXJ0KGEyMiAqIGEyMiArIGEzMiAqIGEzMikpO1xuICAgICAgYW5nbGUgPSBfYXRhbjIoYTEyLCBhMjIpO1xuICAgICAgc2tld1ggPSBNYXRoLmFicyhhbmdsZSkgPiAwLjAwMDIgPyBhbmdsZSAqIF9SQUQyREVHIDogMDtcbiAgICAgIHBlcnNwZWN0aXZlID0gYTQzID8gMSAvIChhNDMgPCAwID8gLWE0MyA6IGE0MykgOiAwO1xuICAgIH1cblxuICAgIGlmIChjYWNoZS5zdmcpIHtcbiAgICAgIC8vc2Vuc2UgaWYgdGhlcmUgYXJlIENTUyB0cmFuc2Zvcm1zIGFwcGxpZWQgb24gYW4gU1ZHIGVsZW1lbnQgaW4gd2hpY2ggY2FzZSB3ZSBtdXN0IG92ZXJ3cml0ZSB0aGVtIHdoZW4gcmVuZGVyaW5nLiBUaGUgdHJhbnNmb3JtIGF0dHJpYnV0ZSBpcyBtb3JlIHJlbGlhYmxlIGNyb3NzLWJyb3dzZXIsIGJ1dCB3ZSBjYW4ndCBqdXN0IHJlbW92ZSB0aGUgQ1NTIG9uZXMgYmVjYXVzZSB0aGV5IG1heSBiZSBhcHBsaWVkIGluIGEgQ1NTIHJ1bGUgc29tZXdoZXJlIChub3QganVzdCBpbmxpbmUpLlxuICAgICAgdDEgPSB0YXJnZXQuZ2V0QXR0cmlidXRlKFwidHJhbnNmb3JtXCIpO1xuICAgICAgY2FjaGUuZm9yY2VDU1MgPSB0YXJnZXQuc2V0QXR0cmlidXRlKFwidHJhbnNmb3JtXCIsIFwiXCIpIHx8ICFfaXNOdWxsVHJhbnNmb3JtKF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgX3RyYW5zZm9ybVByb3ApKTtcbiAgICAgIHQxICYmIHRhcmdldC5zZXRBdHRyaWJ1dGUoXCJ0cmFuc2Zvcm1cIiwgdDEpO1xuICAgIH1cbiAgfVxuXG4gIGlmIChNYXRoLmFicyhza2V3WCkgPiA5MCAmJiBNYXRoLmFicyhza2V3WCkgPCAyNzApIHtcbiAgICBpZiAoaW52ZXJ0ZWRTY2FsZVgpIHtcbiAgICAgIHNjYWxlWCAqPSAtMTtcbiAgICAgIHNrZXdYICs9IHJvdGF0aW9uIDw9IDAgPyAxODAgOiAtMTgwO1xuICAgICAgcm90YXRpb24gKz0gcm90YXRpb24gPD0gMCA/IDE4MCA6IC0xODA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHNjYWxlWSAqPSAtMTtcbiAgICAgIHNrZXdYICs9IHNrZXdYIDw9IDAgPyAxODAgOiAtMTgwO1xuICAgIH1cbiAgfVxuXG4gIHVuY2FjaGUgPSB1bmNhY2hlIHx8IGNhY2hlLnVuY2FjaGU7XG4gIGNhY2hlLnggPSB4IC0gKChjYWNoZS54UGVyY2VudCA9IHggJiYgKCF1bmNhY2hlICYmIGNhY2hlLnhQZXJjZW50IHx8IChNYXRoLnJvdW5kKHRhcmdldC5vZmZzZXRXaWR0aCAvIDIpID09PSBNYXRoLnJvdW5kKC14KSA/IC01MCA6IDApKSkgPyB0YXJnZXQub2Zmc2V0V2lkdGggKiBjYWNoZS54UGVyY2VudCAvIDEwMCA6IDApICsgcHg7XG4gIGNhY2hlLnkgPSB5IC0gKChjYWNoZS55UGVyY2VudCA9IHkgJiYgKCF1bmNhY2hlICYmIGNhY2hlLnlQZXJjZW50IHx8IChNYXRoLnJvdW5kKHRhcmdldC5vZmZzZXRIZWlnaHQgLyAyKSA9PT0gTWF0aC5yb3VuZCgteSkgPyAtNTAgOiAwKSkpID8gdGFyZ2V0Lm9mZnNldEhlaWdodCAqIGNhY2hlLnlQZXJjZW50IC8gMTAwIDogMCkgKyBweDtcbiAgY2FjaGUueiA9IHogKyBweDtcbiAgY2FjaGUuc2NhbGVYID0gX3JvdW5kKHNjYWxlWCk7XG4gIGNhY2hlLnNjYWxlWSA9IF9yb3VuZChzY2FsZVkpO1xuICBjYWNoZS5yb3RhdGlvbiA9IF9yb3VuZChyb3RhdGlvbikgKyBkZWc7XG4gIGNhY2hlLnJvdGF0aW9uWCA9IF9yb3VuZChyb3RhdGlvblgpICsgZGVnO1xuICBjYWNoZS5yb3RhdGlvblkgPSBfcm91bmQocm90YXRpb25ZKSArIGRlZztcbiAgY2FjaGUuc2tld1ggPSBza2V3WCArIGRlZztcbiAgY2FjaGUuc2tld1kgPSBza2V3WSArIGRlZztcbiAgY2FjaGUudHJhbnNmb3JtUGVyc3BlY3RpdmUgPSBwZXJzcGVjdGl2ZSArIHB4O1xuXG4gIGlmIChjYWNoZS56T3JpZ2luID0gcGFyc2VGbG9hdChvcmlnaW4uc3BsaXQoXCIgXCIpWzJdKSB8fCAhdW5jYWNoZSAmJiBjYWNoZS56T3JpZ2luIHx8IDApIHtcbiAgICBzdHlsZVtfdHJhbnNmb3JtT3JpZ2luUHJvcF0gPSBfZmlyc3RUd29Pbmx5KG9yaWdpbik7XG4gIH1cblxuICBjYWNoZS54T2Zmc2V0ID0gY2FjaGUueU9mZnNldCA9IDA7XG4gIGNhY2hlLmZvcmNlM0QgPSBfY29uZmlnLmZvcmNlM0Q7XG4gIGNhY2hlLnJlbmRlclRyYW5zZm9ybSA9IGNhY2hlLnN2ZyA/IF9yZW5kZXJTVkdUcmFuc2Zvcm1zIDogX3N1cHBvcnRzM0QgPyBfcmVuZGVyQ1NTVHJhbnNmb3JtcyA6IF9yZW5kZXJOb24zRFRyYW5zZm9ybXM7XG4gIGNhY2hlLnVuY2FjaGUgPSAwO1xuICByZXR1cm4gY2FjaGU7XG59LFxuICAgIF9maXJzdFR3b09ubHkgPSBmdW5jdGlvbiBfZmlyc3RUd29Pbmx5KHZhbHVlKSB7XG4gIHJldHVybiAodmFsdWUgPSB2YWx1ZS5zcGxpdChcIiBcIikpWzBdICsgXCIgXCIgKyB2YWx1ZVsxXTtcbn0sXG4gICAgLy9mb3IgaGFuZGxpbmcgdHJhbnNmb3JtT3JpZ2luIHZhbHVlcywgc3RyaXBwaW5nIG91dCB0aGUgM3JkIGRpbWVuc2lvblxuX2FkZFB4VHJhbnNsYXRlID0gZnVuY3Rpb24gX2FkZFB4VHJhbnNsYXRlKHRhcmdldCwgc3RhcnQsIHZhbHVlKSB7XG4gIHZhciB1bml0ID0gZ2V0VW5pdChzdGFydCk7XG4gIHJldHVybiBfcm91bmQocGFyc2VGbG9hdChzdGFydCkgKyBwYXJzZUZsb2F0KF9jb252ZXJ0VG9Vbml0KHRhcmdldCwgXCJ4XCIsIHZhbHVlICsgXCJweFwiLCB1bml0KSkpICsgdW5pdDtcbn0sXG4gICAgX3JlbmRlck5vbjNEVHJhbnNmb3JtcyA9IGZ1bmN0aW9uIF9yZW5kZXJOb24zRFRyYW5zZm9ybXMocmF0aW8sIGNhY2hlKSB7XG4gIGNhY2hlLnogPSBcIjBweFwiO1xuICBjYWNoZS5yb3RhdGlvblkgPSBjYWNoZS5yb3RhdGlvblggPSBcIjBkZWdcIjtcbiAgY2FjaGUuZm9yY2UzRCA9IDA7XG5cbiAgX3JlbmRlckNTU1RyYW5zZm9ybXMocmF0aW8sIGNhY2hlKTtcbn0sXG4gICAgX3plcm9EZWcgPSBcIjBkZWdcIixcbiAgICBfemVyb1B4ID0gXCIwcHhcIixcbiAgICBfZW5kUGFyZW50aGVzaXMgPSBcIikgXCIsXG4gICAgX3JlbmRlckNTU1RyYW5zZm9ybXMgPSBmdW5jdGlvbiBfcmVuZGVyQ1NTVHJhbnNmb3JtcyhyYXRpbywgY2FjaGUpIHtcbiAgdmFyIF9yZWYgPSBjYWNoZSB8fCB0aGlzLFxuICAgICAgeFBlcmNlbnQgPSBfcmVmLnhQZXJjZW50LFxuICAgICAgeVBlcmNlbnQgPSBfcmVmLnlQZXJjZW50LFxuICAgICAgeCA9IF9yZWYueCxcbiAgICAgIHkgPSBfcmVmLnksXG4gICAgICB6ID0gX3JlZi56LFxuICAgICAgcm90YXRpb24gPSBfcmVmLnJvdGF0aW9uLFxuICAgICAgcm90YXRpb25ZID0gX3JlZi5yb3RhdGlvblksXG4gICAgICByb3RhdGlvblggPSBfcmVmLnJvdGF0aW9uWCxcbiAgICAgIHNrZXdYID0gX3JlZi5za2V3WCxcbiAgICAgIHNrZXdZID0gX3JlZi5za2V3WSxcbiAgICAgIHNjYWxlWCA9IF9yZWYuc2NhbGVYLFxuICAgICAgc2NhbGVZID0gX3JlZi5zY2FsZVksXG4gICAgICB0cmFuc2Zvcm1QZXJzcGVjdGl2ZSA9IF9yZWYudHJhbnNmb3JtUGVyc3BlY3RpdmUsXG4gICAgICBmb3JjZTNEID0gX3JlZi5mb3JjZTNELFxuICAgICAgdGFyZ2V0ID0gX3JlZi50YXJnZXQsXG4gICAgICB6T3JpZ2luID0gX3JlZi56T3JpZ2luLFxuICAgICAgdHJhbnNmb3JtcyA9IFwiXCIsXG4gICAgICB1c2UzRCA9IGZvcmNlM0QgPT09IFwiYXV0b1wiICYmIHJhdGlvICYmIHJhdGlvICE9PSAxIHx8IGZvcmNlM0QgPT09IHRydWU7IC8vIFNhZmFyaSBoYXMgYSBidWcgdGhhdCBjYXVzZXMgaXQgbm90IHRvIHJlbmRlciAzRCB0cmFuc2Zvcm0tb3JpZ2luIHZhbHVlcyBwcm9wZXJseSwgc28gd2UgZm9yY2UgdGhlIHogb3JpZ2luIHRvIDAsIHJlY29yZCBpdCBpbiB0aGUgY2FjaGUsIGFuZCB0aGVuIGRvIHRoZSBtYXRoIGhlcmUgdG8gb2Zmc2V0IHRoZSB0cmFuc2xhdGUgdmFsdWVzIGFjY29yZGluZ2x5IChiYXNpY2FsbHkgZG8gdGhlIDNEIHRyYW5zZm9ybS1vcmlnaW4gcGFydCBtYW51YWxseSlcblxuXG4gIGlmICh6T3JpZ2luICYmIChyb3RhdGlvblggIT09IF96ZXJvRGVnIHx8IHJvdGF0aW9uWSAhPT0gX3plcm9EZWcpKSB7XG4gICAgdmFyIGFuZ2xlID0gcGFyc2VGbG9hdChyb3RhdGlvblkpICogX0RFRzJSQUQsXG4gICAgICAgIGExMyA9IE1hdGguc2luKGFuZ2xlKSxcbiAgICAgICAgYTMzID0gTWF0aC5jb3MoYW5nbGUpLFxuICAgICAgICBjb3M7XG5cbiAgICBhbmdsZSA9IHBhcnNlRmxvYXQocm90YXRpb25YKSAqIF9ERUcyUkFEO1xuICAgIGNvcyA9IE1hdGguY29zKGFuZ2xlKTtcbiAgICB4ID0gX2FkZFB4VHJhbnNsYXRlKHRhcmdldCwgeCwgYTEzICogY29zICogLXpPcmlnaW4pO1xuICAgIHkgPSBfYWRkUHhUcmFuc2xhdGUodGFyZ2V0LCB5LCAtTWF0aC5zaW4oYW5nbGUpICogLXpPcmlnaW4pO1xuICAgIHogPSBfYWRkUHhUcmFuc2xhdGUodGFyZ2V0LCB6LCBhMzMgKiBjb3MgKiAtek9yaWdpbiArIHpPcmlnaW4pO1xuICB9XG5cbiAgaWYgKHRyYW5zZm9ybVBlcnNwZWN0aXZlICE9PSBfemVyb1B4KSB7XG4gICAgdHJhbnNmb3JtcyArPSBcInBlcnNwZWN0aXZlKFwiICsgdHJhbnNmb3JtUGVyc3BlY3RpdmUgKyBfZW5kUGFyZW50aGVzaXM7XG4gIH1cblxuICBpZiAoeFBlcmNlbnQgfHwgeVBlcmNlbnQpIHtcbiAgICB0cmFuc2Zvcm1zICs9IFwidHJhbnNsYXRlKFwiICsgeFBlcmNlbnQgKyBcIiUsIFwiICsgeVBlcmNlbnQgKyBcIiUpIFwiO1xuICB9XG5cbiAgaWYgKHVzZTNEIHx8IHggIT09IF96ZXJvUHggfHwgeSAhPT0gX3plcm9QeCB8fCB6ICE9PSBfemVyb1B4KSB7XG4gICAgdHJhbnNmb3JtcyArPSB6ICE9PSBfemVyb1B4IHx8IHVzZTNEID8gXCJ0cmFuc2xhdGUzZChcIiArIHggKyBcIiwgXCIgKyB5ICsgXCIsIFwiICsgeiArIFwiKSBcIiA6IFwidHJhbnNsYXRlKFwiICsgeCArIFwiLCBcIiArIHkgKyBfZW5kUGFyZW50aGVzaXM7XG4gIH1cblxuICBpZiAocm90YXRpb24gIT09IF96ZXJvRGVnKSB7XG4gICAgdHJhbnNmb3JtcyArPSBcInJvdGF0ZShcIiArIHJvdGF0aW9uICsgX2VuZFBhcmVudGhlc2lzO1xuICB9XG5cbiAgaWYgKHJvdGF0aW9uWSAhPT0gX3plcm9EZWcpIHtcbiAgICB0cmFuc2Zvcm1zICs9IFwicm90YXRlWShcIiArIHJvdGF0aW9uWSArIF9lbmRQYXJlbnRoZXNpcztcbiAgfVxuXG4gIGlmIChyb3RhdGlvblggIT09IF96ZXJvRGVnKSB7XG4gICAgdHJhbnNmb3JtcyArPSBcInJvdGF0ZVgoXCIgKyByb3RhdGlvblggKyBfZW5kUGFyZW50aGVzaXM7XG4gIH1cblxuICBpZiAoc2tld1ggIT09IF96ZXJvRGVnIHx8IHNrZXdZICE9PSBfemVyb0RlZykge1xuICAgIHRyYW5zZm9ybXMgKz0gXCJza2V3KFwiICsgc2tld1ggKyBcIiwgXCIgKyBza2V3WSArIF9lbmRQYXJlbnRoZXNpcztcbiAgfVxuXG4gIGlmIChzY2FsZVggIT09IDEgfHwgc2NhbGVZICE9PSAxKSB7XG4gICAgdHJhbnNmb3JtcyArPSBcInNjYWxlKFwiICsgc2NhbGVYICsgXCIsIFwiICsgc2NhbGVZICsgX2VuZFBhcmVudGhlc2lzO1xuICB9XG5cbiAgdGFyZ2V0LnN0eWxlW190cmFuc2Zvcm1Qcm9wXSA9IHRyYW5zZm9ybXMgfHwgXCJ0cmFuc2xhdGUoMCwgMClcIjtcbn0sXG4gICAgX3JlbmRlclNWR1RyYW5zZm9ybXMgPSBmdW5jdGlvbiBfcmVuZGVyU1ZHVHJhbnNmb3JtcyhyYXRpbywgY2FjaGUpIHtcbiAgdmFyIF9yZWYyID0gY2FjaGUgfHwgdGhpcyxcbiAgICAgIHhQZXJjZW50ID0gX3JlZjIueFBlcmNlbnQsXG4gICAgICB5UGVyY2VudCA9IF9yZWYyLnlQZXJjZW50LFxuICAgICAgeCA9IF9yZWYyLngsXG4gICAgICB5ID0gX3JlZjIueSxcbiAgICAgIHJvdGF0aW9uID0gX3JlZjIucm90YXRpb24sXG4gICAgICBza2V3WCA9IF9yZWYyLnNrZXdYLFxuICAgICAgc2tld1kgPSBfcmVmMi5za2V3WSxcbiAgICAgIHNjYWxlWCA9IF9yZWYyLnNjYWxlWCxcbiAgICAgIHNjYWxlWSA9IF9yZWYyLnNjYWxlWSxcbiAgICAgIHRhcmdldCA9IF9yZWYyLnRhcmdldCxcbiAgICAgIHhPcmlnaW4gPSBfcmVmMi54T3JpZ2luLFxuICAgICAgeU9yaWdpbiA9IF9yZWYyLnlPcmlnaW4sXG4gICAgICB4T2Zmc2V0ID0gX3JlZjIueE9mZnNldCxcbiAgICAgIHlPZmZzZXQgPSBfcmVmMi55T2Zmc2V0LFxuICAgICAgZm9yY2VDU1MgPSBfcmVmMi5mb3JjZUNTUyxcbiAgICAgIHR4ID0gcGFyc2VGbG9hdCh4KSxcbiAgICAgIHR5ID0gcGFyc2VGbG9hdCh5KSxcbiAgICAgIGExMSxcbiAgICAgIGEyMSxcbiAgICAgIGExMixcbiAgICAgIGEyMixcbiAgICAgIHRlbXA7XG5cbiAgcm90YXRpb24gPSBwYXJzZUZsb2F0KHJvdGF0aW9uKTtcbiAgc2tld1ggPSBwYXJzZUZsb2F0KHNrZXdYKTtcbiAgc2tld1kgPSBwYXJzZUZsb2F0KHNrZXdZKTtcblxuICBpZiAoc2tld1kpIHtcbiAgICAvL2ZvciBwZXJmb3JtYW5jZSByZWFzb25zLCB3ZSBjb21iaW5lIGFsbCBza2V3aW5nIGludG8gdGhlIHNrZXdYIGFuZCByb3RhdGlvbiB2YWx1ZXMuIFJlbWVtYmVyLCBhIHNrZXdZIG9mIDEwIGRlZ3JlZXMgbG9va3MgdGhlIHNhbWUgYXMgYSByb3RhdGlvbiBvZiAxMCBkZWdyZWVzIHBsdXMgYSBza2V3WCBvZiAxMCBkZWdyZWVzLlxuICAgIHNrZXdZID0gcGFyc2VGbG9hdChza2V3WSk7XG4gICAgc2tld1ggKz0gc2tld1k7XG4gICAgcm90YXRpb24gKz0gc2tld1k7XG4gIH1cblxuICBpZiAocm90YXRpb24gfHwgc2tld1gpIHtcbiAgICByb3RhdGlvbiAqPSBfREVHMlJBRDtcbiAgICBza2V3WCAqPSBfREVHMlJBRDtcbiAgICBhMTEgPSBNYXRoLmNvcyhyb3RhdGlvbikgKiBzY2FsZVg7XG4gICAgYTIxID0gTWF0aC5zaW4ocm90YXRpb24pICogc2NhbGVYO1xuICAgIGExMiA9IE1hdGguc2luKHJvdGF0aW9uIC0gc2tld1gpICogLXNjYWxlWTtcbiAgICBhMjIgPSBNYXRoLmNvcyhyb3RhdGlvbiAtIHNrZXdYKSAqIHNjYWxlWTtcblxuICAgIGlmIChza2V3WCkge1xuICAgICAgc2tld1kgKj0gX0RFRzJSQUQ7XG4gICAgICB0ZW1wID0gTWF0aC50YW4oc2tld1ggLSBza2V3WSk7XG4gICAgICB0ZW1wID0gTWF0aC5zcXJ0KDEgKyB0ZW1wICogdGVtcCk7XG4gICAgICBhMTIgKj0gdGVtcDtcbiAgICAgIGEyMiAqPSB0ZW1wO1xuXG4gICAgICBpZiAoc2tld1kpIHtcbiAgICAgICAgdGVtcCA9IE1hdGgudGFuKHNrZXdZKTtcbiAgICAgICAgdGVtcCA9IE1hdGguc3FydCgxICsgdGVtcCAqIHRlbXApO1xuICAgICAgICBhMTEgKj0gdGVtcDtcbiAgICAgICAgYTIxICo9IHRlbXA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgYTExID0gX3JvdW5kKGExMSk7XG4gICAgYTIxID0gX3JvdW5kKGEyMSk7XG4gICAgYTEyID0gX3JvdW5kKGExMik7XG4gICAgYTIyID0gX3JvdW5kKGEyMik7XG4gIH0gZWxzZSB7XG4gICAgYTExID0gc2NhbGVYO1xuICAgIGEyMiA9IHNjYWxlWTtcbiAgICBhMjEgPSBhMTIgPSAwO1xuICB9XG5cbiAgaWYgKHR4ICYmICF+KHggKyBcIlwiKS5pbmRleE9mKFwicHhcIikgfHwgdHkgJiYgIX4oeSArIFwiXCIpLmluZGV4T2YoXCJweFwiKSkge1xuICAgIHR4ID0gX2NvbnZlcnRUb1VuaXQodGFyZ2V0LCBcInhcIiwgeCwgXCJweFwiKTtcbiAgICB0eSA9IF9jb252ZXJ0VG9Vbml0KHRhcmdldCwgXCJ5XCIsIHksIFwicHhcIik7XG4gIH1cblxuICBpZiAoeE9yaWdpbiB8fCB5T3JpZ2luIHx8IHhPZmZzZXQgfHwgeU9mZnNldCkge1xuICAgIHR4ID0gX3JvdW5kKHR4ICsgeE9yaWdpbiAtICh4T3JpZ2luICogYTExICsgeU9yaWdpbiAqIGExMikgKyB4T2Zmc2V0KTtcbiAgICB0eSA9IF9yb3VuZCh0eSArIHlPcmlnaW4gLSAoeE9yaWdpbiAqIGEyMSArIHlPcmlnaW4gKiBhMjIpICsgeU9mZnNldCk7XG4gIH1cblxuICBpZiAoeFBlcmNlbnQgfHwgeVBlcmNlbnQpIHtcbiAgICAvL1RoZSBTVkcgc3BlYyBkb2Vzbid0IHN1cHBvcnQgcGVyY2VudGFnZS1iYXNlZCB0cmFuc2xhdGlvbiBpbiB0aGUgXCJ0cmFuc2Zvcm1cIiBhdHRyaWJ1dGUsIHNvIHdlIG1lcmdlIGl0IGludG8gdGhlIHRyYW5zbGF0aW9uIHRvIHNpbXVsYXRlIGl0LlxuICAgIHRlbXAgPSB0YXJnZXQuZ2V0QkJveCgpO1xuICAgIHR4ID0gX3JvdW5kKHR4ICsgeFBlcmNlbnQgLyAxMDAgKiB0ZW1wLndpZHRoKTtcbiAgICB0eSA9IF9yb3VuZCh0eSArIHlQZXJjZW50IC8gMTAwICogdGVtcC5oZWlnaHQpO1xuICB9XG5cbiAgdGVtcCA9IFwibWF0cml4KFwiICsgYTExICsgXCIsXCIgKyBhMjEgKyBcIixcIiArIGExMiArIFwiLFwiICsgYTIyICsgXCIsXCIgKyB0eCArIFwiLFwiICsgdHkgKyBcIilcIjtcbiAgdGFyZ2V0LnNldEF0dHJpYnV0ZShcInRyYW5zZm9ybVwiLCB0ZW1wKTtcbiAgZm9yY2VDU1MgJiYgKHRhcmdldC5zdHlsZVtfdHJhbnNmb3JtUHJvcF0gPSB0ZW1wKTsgLy9zb21lIGJyb3dzZXJzIHByaW9yaXRpemUgQ1NTIHRyYW5zZm9ybXMgb3ZlciB0aGUgdHJhbnNmb3JtIGF0dHJpYnV0ZS4gV2hlbiB3ZSBzZW5zZSB0aGF0IHRoZSB1c2VyIGhhcyBDU1MgdHJhbnNmb3JtcyBhcHBsaWVkLCB3ZSBtdXN0IG92ZXJ3cml0ZSB0aGVtIHRoaXMgd2F5IChvdGhlcndpc2Ugc29tZSBicm93c2VyIHNpbXBseSB3b24ndCByZW5kZXIgdGhlIHRyYW5zZm9ybSBhdHRyaWJ1dGUgY2hhbmdlcyEpXG59LFxuICAgIF9hZGRSb3RhdGlvbmFsUHJvcFR3ZWVuID0gZnVuY3Rpb24gX2FkZFJvdGF0aW9uYWxQcm9wVHdlZW4ocGx1Z2luLCB0YXJnZXQsIHByb3BlcnR5LCBzdGFydE51bSwgZW5kVmFsdWUpIHtcbiAgdmFyIGNhcCA9IDM2MCxcbiAgICAgIGlzU3RyaW5nID0gX2lzU3RyaW5nKGVuZFZhbHVlKSxcbiAgICAgIGVuZE51bSA9IHBhcnNlRmxvYXQoZW5kVmFsdWUpICogKGlzU3RyaW5nICYmIH5lbmRWYWx1ZS5pbmRleE9mKFwicmFkXCIpID8gX1JBRDJERUcgOiAxKSxcbiAgICAgIGNoYW5nZSA9IGVuZE51bSAtIHN0YXJ0TnVtLFxuICAgICAgZmluYWxWYWx1ZSA9IHN0YXJ0TnVtICsgY2hhbmdlICsgXCJkZWdcIixcbiAgICAgIGRpcmVjdGlvbixcbiAgICAgIHB0O1xuXG4gIGlmIChpc1N0cmluZykge1xuICAgIGRpcmVjdGlvbiA9IGVuZFZhbHVlLnNwbGl0KFwiX1wiKVsxXTtcblxuICAgIGlmIChkaXJlY3Rpb24gPT09IFwic2hvcnRcIikge1xuICAgICAgY2hhbmdlICU9IGNhcDtcblxuICAgICAgaWYgKGNoYW5nZSAhPT0gY2hhbmdlICUgKGNhcCAvIDIpKSB7XG4gICAgICAgIGNoYW5nZSArPSBjaGFuZ2UgPCAwID8gY2FwIDogLWNhcDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoZGlyZWN0aW9uID09PSBcImN3XCIgJiYgY2hhbmdlIDwgMCkge1xuICAgICAgY2hhbmdlID0gKGNoYW5nZSArIGNhcCAqIF9iaWdOdW0pICUgY2FwIC0gfn4oY2hhbmdlIC8gY2FwKSAqIGNhcDtcbiAgICB9IGVsc2UgaWYgKGRpcmVjdGlvbiA9PT0gXCJjY3dcIiAmJiBjaGFuZ2UgPiAwKSB7XG4gICAgICBjaGFuZ2UgPSAoY2hhbmdlIC0gY2FwICogX2JpZ051bSkgJSBjYXAgLSB+fihjaGFuZ2UgLyBjYXApICogY2FwO1xuICAgIH1cbiAgfVxuXG4gIHBsdWdpbi5fcHQgPSBwdCA9IG5ldyBQcm9wVHdlZW4ocGx1Z2luLl9wdCwgdGFyZ2V0LCBwcm9wZXJ0eSwgc3RhcnROdW0sIGNoYW5nZSwgX3JlbmRlclByb3BXaXRoRW5kKTtcbiAgcHQuZSA9IGZpbmFsVmFsdWU7XG4gIHB0LnUgPSBcImRlZ1wiO1xuXG4gIHBsdWdpbi5fcHJvcHMucHVzaChwcm9wZXJ0eSk7XG5cbiAgcmV0dXJuIHB0O1xufSxcbiAgICBfYXNzaWduID0gZnVuY3Rpb24gX2Fzc2lnbih0YXJnZXQsIHNvdXJjZSkge1xuICAvLyBJbnRlcm5ldCBFeHBsb3JlciBkb2Vzbid0IGhhdmUgT2JqZWN0LmFzc2lnbigpLCBzbyB3ZSByZWNyZWF0ZSBpdCBoZXJlLlxuICBmb3IgKHZhciBwIGluIHNvdXJjZSkge1xuICAgIHRhcmdldFtwXSA9IHNvdXJjZVtwXTtcbiAgfVxuXG4gIHJldHVybiB0YXJnZXQ7XG59LFxuICAgIF9hZGRSYXdUcmFuc2Zvcm1QVHMgPSBmdW5jdGlvbiBfYWRkUmF3VHJhbnNmb3JtUFRzKHBsdWdpbiwgdHJhbnNmb3JtcywgdGFyZ2V0KSB7XG4gIC8vZm9yIGhhbmRsaW5nIGNhc2VzIHdoZXJlIHNvbWVvbmUgcGFzc2VzIGluIGEgd2hvbGUgdHJhbnNmb3JtIHN0cmluZywgbGlrZSB0cmFuc2Zvcm06IFwic2NhbGUoMiwgMykgcm90YXRlKDIwZGVnKSB0cmFuc2xhdGVZKDMwZW0pXCJcbiAgdmFyIHN0YXJ0Q2FjaGUgPSBfYXNzaWduKHt9LCB0YXJnZXQuX2dzYXApLFxuICAgICAgZXhjbHVkZSA9IFwicGVyc3BlY3RpdmUsZm9yY2UzRCx0cmFuc2Zvcm1PcmlnaW4sc3ZnT3JpZ2luXCIsXG4gICAgICBzdHlsZSA9IHRhcmdldC5zdHlsZSxcbiAgICAgIGVuZENhY2hlLFxuICAgICAgcCxcbiAgICAgIHN0YXJ0VmFsdWUsXG4gICAgICBlbmRWYWx1ZSxcbiAgICAgIHN0YXJ0TnVtLFxuICAgICAgZW5kTnVtLFxuICAgICAgc3RhcnRVbml0LFxuICAgICAgZW5kVW5pdDtcblxuICBpZiAoc3RhcnRDYWNoZS5zdmcpIHtcbiAgICBzdGFydFZhbHVlID0gdGFyZ2V0LmdldEF0dHJpYnV0ZShcInRyYW5zZm9ybVwiKTtcbiAgICB0YXJnZXQuc2V0QXR0cmlidXRlKFwidHJhbnNmb3JtXCIsIFwiXCIpO1xuICAgIHN0eWxlW190cmFuc2Zvcm1Qcm9wXSA9IHRyYW5zZm9ybXM7XG4gICAgZW5kQ2FjaGUgPSBfcGFyc2VUcmFuc2Zvcm0odGFyZ2V0LCAxKTtcblxuICAgIF9yZW1vdmVQcm9wZXJ0eSh0YXJnZXQsIF90cmFuc2Zvcm1Qcm9wKTtcblxuICAgIHRhcmdldC5zZXRBdHRyaWJ1dGUoXCJ0cmFuc2Zvcm1cIiwgc3RhcnRWYWx1ZSk7XG4gIH0gZWxzZSB7XG4gICAgc3RhcnRWYWx1ZSA9IGdldENvbXB1dGVkU3R5bGUodGFyZ2V0KVtfdHJhbnNmb3JtUHJvcF07XG4gICAgc3R5bGVbX3RyYW5zZm9ybVByb3BdID0gdHJhbnNmb3JtcztcbiAgICBlbmRDYWNoZSA9IF9wYXJzZVRyYW5zZm9ybSh0YXJnZXQsIDEpO1xuICAgIHN0eWxlW190cmFuc2Zvcm1Qcm9wXSA9IHN0YXJ0VmFsdWU7XG4gIH1cblxuICBmb3IgKHAgaW4gX3RyYW5zZm9ybVByb3BzKSB7XG4gICAgc3RhcnRWYWx1ZSA9IHN0YXJ0Q2FjaGVbcF07XG4gICAgZW5kVmFsdWUgPSBlbmRDYWNoZVtwXTtcblxuICAgIGlmIChzdGFydFZhbHVlICE9PSBlbmRWYWx1ZSAmJiBleGNsdWRlLmluZGV4T2YocCkgPCAwKSB7XG4gICAgICAvL3R3ZWVuaW5nIHRvIG5vIHBlcnNwZWN0aXZlIGdpdmVzIHZlcnkgdW5pbnR1aXRpdmUgcmVzdWx0cyAtIGp1c3Qga2VlcCB0aGUgc2FtZSBwZXJzcGVjdGl2ZSBpbiB0aGF0IGNhc2UuXG4gICAgICBzdGFydFVuaXQgPSBnZXRVbml0KHN0YXJ0VmFsdWUpO1xuICAgICAgZW5kVW5pdCA9IGdldFVuaXQoZW5kVmFsdWUpO1xuICAgICAgc3RhcnROdW0gPSBzdGFydFVuaXQgIT09IGVuZFVuaXQgPyBfY29udmVydFRvVW5pdCh0YXJnZXQsIHAsIHN0YXJ0VmFsdWUsIGVuZFVuaXQpIDogcGFyc2VGbG9hdChzdGFydFZhbHVlKTtcbiAgICAgIGVuZE51bSA9IHBhcnNlRmxvYXQoZW5kVmFsdWUpO1xuICAgICAgcGx1Z2luLl9wdCA9IG5ldyBQcm9wVHdlZW4ocGx1Z2luLl9wdCwgZW5kQ2FjaGUsIHAsIHN0YXJ0TnVtLCBlbmROdW0gLSBzdGFydE51bSwgX3JlbmRlckNTU1Byb3ApO1xuICAgICAgcGx1Z2luLl9wdC51ID0gZW5kVW5pdCB8fCAwO1xuXG4gICAgICBwbHVnaW4uX3Byb3BzLnB1c2gocCk7XG4gICAgfVxuICB9XG5cbiAgX2Fzc2lnbihlbmRDYWNoZSwgc3RhcnRDYWNoZSk7XG59OyAvLyBoYW5kbGUgc3BsaXR0aW5nIGFwYXJ0IHBhZGRpbmcsIG1hcmdpbiwgYm9yZGVyV2lkdGgsIGFuZCBib3JkZXJSYWRpdXMgaW50byB0aGVpciA0IGNvbXBvbmVudHMuIEZpcmVmb3gsIGZvciBleGFtcGxlLCB3b24ndCByZXBvcnQgYm9yZGVyUmFkaXVzIGNvcnJlY3RseSAtIGl0IHdpbGwgb25seSBkbyBib3JkZXJUb3BMZWZ0UmFkaXVzIGFuZCB0aGUgb3RoZXIgY29ybmVycy4gV2UgYWxzbyB3YW50IHRvIGhhbmRsZSBwYWRkaW5nVG9wLCBtYXJnaW5MZWZ0LCBib3JkZXJSaWdodFdpZHRoLCBldGMuXG5cblxuX2ZvckVhY2hOYW1lKFwicGFkZGluZyxtYXJnaW4sV2lkdGgsUmFkaXVzXCIsIGZ1bmN0aW9uIChuYW1lLCBpbmRleCkge1xuICB2YXIgdCA9IFwiVG9wXCIsXG4gICAgICByID0gXCJSaWdodFwiLFxuICAgICAgYiA9IFwiQm90dG9tXCIsXG4gICAgICBsID0gXCJMZWZ0XCIsXG4gICAgICBwcm9wcyA9IChpbmRleCA8IDMgPyBbdCwgciwgYiwgbF0gOiBbdCArIGwsIHQgKyByLCBiICsgciwgYiArIGxdKS5tYXAoZnVuY3Rpb24gKHNpZGUpIHtcbiAgICByZXR1cm4gaW5kZXggPCAyID8gbmFtZSArIHNpZGUgOiBcImJvcmRlclwiICsgc2lkZSArIG5hbWU7XG4gIH0pO1xuXG4gIF9zcGVjaWFsUHJvcHNbaW5kZXggPiAxID8gXCJib3JkZXJcIiArIG5hbWUgOiBuYW1lXSA9IGZ1bmN0aW9uIChwbHVnaW4sIHRhcmdldCwgcHJvcGVydHksIGVuZFZhbHVlLCB0d2Vlbikge1xuICAgIHZhciBhLCB2YXJzO1xuXG4gICAgaWYgKGFyZ3VtZW50cy5sZW5ndGggPCA0KSB7XG4gICAgICAvLyBnZXR0ZXIsIHBhc3NlZCB0YXJnZXQsIHByb3BlcnR5LCBhbmQgdW5pdCAoZnJvbSBfZ2V0KCkpXG4gICAgICBhID0gcHJvcHMubWFwKGZ1bmN0aW9uIChwcm9wKSB7XG4gICAgICAgIHJldHVybiBfZ2V0KHBsdWdpbiwgcHJvcCwgcHJvcGVydHkpO1xuICAgICAgfSk7XG4gICAgICB2YXJzID0gYS5qb2luKFwiIFwiKTtcbiAgICAgIHJldHVybiB2YXJzLnNwbGl0KGFbMF0pLmxlbmd0aCA9PT0gNSA/IGFbMF0gOiB2YXJzO1xuICAgIH1cblxuICAgIGEgPSAoZW5kVmFsdWUgKyBcIlwiKS5zcGxpdChcIiBcIik7XG4gICAgdmFycyA9IHt9O1xuICAgIHByb3BzLmZvckVhY2goZnVuY3Rpb24gKHByb3AsIGkpIHtcbiAgICAgIHJldHVybiB2YXJzW3Byb3BdID0gYVtpXSA9IGFbaV0gfHwgYVsoaSAtIDEpIC8gMiB8IDBdO1xuICAgIH0pO1xuICAgIHBsdWdpbi5pbml0KHRhcmdldCwgdmFycywgdHdlZW4pO1xuICB9O1xufSk7XG5cbmV4cG9ydCB2YXIgQ1NTUGx1Z2luID0ge1xuICBuYW1lOiBcImNzc1wiLFxuICByZWdpc3RlcjogX2luaXRDb3JlLFxuICB0YXJnZXRUZXN0OiBmdW5jdGlvbiB0YXJnZXRUZXN0KHRhcmdldCkge1xuICAgIHJldHVybiB0YXJnZXQuc3R5bGUgJiYgdGFyZ2V0Lm5vZGVUeXBlO1xuICB9LFxuICBpbml0OiBmdW5jdGlvbiBpbml0KHRhcmdldCwgdmFycywgdHdlZW4sIGluZGV4LCB0YXJnZXRzKSB7XG4gICAgdmFyIHByb3BzID0gdGhpcy5fcHJvcHMsXG4gICAgICAgIHN0eWxlID0gdGFyZ2V0LnN0eWxlLFxuICAgICAgICBzdGFydEF0ID0gdHdlZW4udmFycy5zdGFydEF0LFxuICAgICAgICBzdGFydFZhbHVlLFxuICAgICAgICBlbmRWYWx1ZSxcbiAgICAgICAgZW5kTnVtLFxuICAgICAgICBzdGFydE51bSxcbiAgICAgICAgdHlwZSxcbiAgICAgICAgc3BlY2lhbFByb3AsXG4gICAgICAgIHAsXG4gICAgICAgIHN0YXJ0VW5pdCxcbiAgICAgICAgZW5kVW5pdCxcbiAgICAgICAgcmVsYXRpdmUsXG4gICAgICAgIGlzVHJhbnNmb3JtUmVsYXRlZCxcbiAgICAgICAgdHJhbnNmb3JtUHJvcFR3ZWVuLFxuICAgICAgICBjYWNoZSxcbiAgICAgICAgc21vb3RoLFxuICAgICAgICBoYXNQcmlvcml0eSxcbiAgICAgICAgaW5saW5lUHJvcHMsXG4gICAgICAgIGZpbmFsVHJhbnNmb3JtVmFsdWU7XG4gICAgX3BsdWdpbkluaXR0ZWQgfHwgX2luaXRDb3JlKCk7IC8vIHdlIG1heSBjYWxsIGluaXQoKSBtdWx0aXBsZSB0aW1lcyBvbiB0aGUgc2FtZSBwbHVnaW4gaW5zdGFuY2UsIGxpa2Ugd2hlbiBhZGRpbmcgc3BlY2lhbCBwcm9wZXJ0aWVzLCBzbyBtYWtlIHN1cmUgd2UgZG9uJ3Qgb3ZlcndyaXRlIHRoZSByZXZlcnQgZGF0YSBvciBpbmxpbmVQcm9wc1xuXG4gICAgdGhpcy5zdHlsZXMgPSB0aGlzLnN0eWxlcyB8fCBfZ2V0U3R5bGVTYXZlcih0YXJnZXQpO1xuICAgIGlubGluZVByb3BzID0gdGhpcy5zdHlsZXMucHJvcHM7XG4gICAgdGhpcy50d2VlbiA9IHR3ZWVuO1xuXG4gICAgZm9yIChwIGluIHZhcnMpIHtcbiAgICAgIGlmIChwID09PSBcImF1dG9Sb3VuZFwiKSB7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBlbmRWYWx1ZSA9IHZhcnNbcF07XG5cbiAgICAgIGlmIChfcGx1Z2luc1twXSAmJiBfY2hlY2tQbHVnaW4ocCwgdmFycywgdHdlZW4sIGluZGV4LCB0YXJnZXQsIHRhcmdldHMpKSB7XG4gICAgICAgIC8vIHBsdWdpbnNcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG5cbiAgICAgIHR5cGUgPSB0eXBlb2YgZW5kVmFsdWU7XG4gICAgICBzcGVjaWFsUHJvcCA9IF9zcGVjaWFsUHJvcHNbcF07XG5cbiAgICAgIGlmICh0eXBlID09PSBcImZ1bmN0aW9uXCIpIHtcbiAgICAgICAgZW5kVmFsdWUgPSBlbmRWYWx1ZS5jYWxsKHR3ZWVuLCBpbmRleCwgdGFyZ2V0LCB0YXJnZXRzKTtcbiAgICAgICAgdHlwZSA9IHR5cGVvZiBlbmRWYWx1ZTtcbiAgICAgIH1cblxuICAgICAgaWYgKHR5cGUgPT09IFwic3RyaW5nXCIgJiYgfmVuZFZhbHVlLmluZGV4T2YoXCJyYW5kb20oXCIpKSB7XG4gICAgICAgIGVuZFZhbHVlID0gX3JlcGxhY2VSYW5kb20oZW5kVmFsdWUpO1xuICAgICAgfVxuXG4gICAgICBpZiAoc3BlY2lhbFByb3ApIHtcbiAgICAgICAgc3BlY2lhbFByb3AodGhpcywgdGFyZ2V0LCBwLCBlbmRWYWx1ZSwgdHdlZW4pICYmIChoYXNQcmlvcml0eSA9IDEpO1xuICAgICAgfSBlbHNlIGlmIChwLnN1YnN0cigwLCAyKSA9PT0gXCItLVwiKSB7XG4gICAgICAgIC8vQ1NTIHZhcmlhYmxlXG4gICAgICAgIHN0YXJ0VmFsdWUgPSAoZ2V0Q29tcHV0ZWRTdHlsZSh0YXJnZXQpLmdldFByb3BlcnR5VmFsdWUocCkgKyBcIlwiKS50cmltKCk7XG4gICAgICAgIGVuZFZhbHVlICs9IFwiXCI7XG4gICAgICAgIF9jb2xvckV4cC5sYXN0SW5kZXggPSAwO1xuXG4gICAgICAgIGlmICghX2NvbG9yRXhwLnRlc3Qoc3RhcnRWYWx1ZSkpIHtcbiAgICAgICAgICAvLyBjb2xvcnMgZG9uJ3QgaGF2ZSB1bml0c1xuICAgICAgICAgIHN0YXJ0VW5pdCA9IGdldFVuaXQoc3RhcnRWYWx1ZSk7XG4gICAgICAgICAgZW5kVW5pdCA9IGdldFVuaXQoZW5kVmFsdWUpO1xuICAgICAgICAgIGVuZFVuaXQgPyBzdGFydFVuaXQgIT09IGVuZFVuaXQgJiYgKHN0YXJ0VmFsdWUgPSBfY29udmVydFRvVW5pdCh0YXJnZXQsIHAsIHN0YXJ0VmFsdWUsIGVuZFVuaXQpICsgZW5kVW5pdCkgOiBzdGFydFVuaXQgJiYgKGVuZFZhbHVlICs9IHN0YXJ0VW5pdCk7XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLmFkZChzdHlsZSwgXCJzZXRQcm9wZXJ0eVwiLCBzdGFydFZhbHVlLCBlbmRWYWx1ZSwgaW5kZXgsIHRhcmdldHMsIDAsIDAsIHApO1xuICAgICAgICBwcm9wcy5wdXNoKHApO1xuICAgICAgICBpbmxpbmVQcm9wcy5wdXNoKHAsIDAsIHN0eWxlW3BdKTtcbiAgICAgIH0gZWxzZSBpZiAodHlwZSAhPT0gXCJ1bmRlZmluZWRcIikge1xuICAgICAgICBpZiAoc3RhcnRBdCAmJiBwIGluIHN0YXJ0QXQpIHtcbiAgICAgICAgICAvLyBpbiBjYXNlIHNvbWVvbmUgaGFyZC1jb2RlcyBhIGNvbXBsZXggdmFsdWUgYXMgdGhlIHN0YXJ0LCBsaWtlIHRvcDogXCJjYWxjKDJ2aCAvIDIpXCIuIFdpdGhvdXQgdGhpcywgaXQnZCB1c2UgdGhlIGNvbXB1dGVkIHZhbHVlIChhbHdheXMgaW4gcHgpXG4gICAgICAgICAgc3RhcnRWYWx1ZSA9IHR5cGVvZiBzdGFydEF0W3BdID09PSBcImZ1bmN0aW9uXCIgPyBzdGFydEF0W3BdLmNhbGwodHdlZW4sIGluZGV4LCB0YXJnZXQsIHRhcmdldHMpIDogc3RhcnRBdFtwXTtcbiAgICAgICAgICBfaXNTdHJpbmcoc3RhcnRWYWx1ZSkgJiYgfnN0YXJ0VmFsdWUuaW5kZXhPZihcInJhbmRvbShcIikgJiYgKHN0YXJ0VmFsdWUgPSBfcmVwbGFjZVJhbmRvbShzdGFydFZhbHVlKSk7XG4gICAgICAgICAgZ2V0VW5pdChzdGFydFZhbHVlICsgXCJcIikgfHwgc3RhcnRWYWx1ZSA9PT0gXCJhdXRvXCIgfHwgKHN0YXJ0VmFsdWUgKz0gX2NvbmZpZy51bml0c1twXSB8fCBnZXRVbml0KF9nZXQodGFyZ2V0LCBwKSkgfHwgXCJcIik7IC8vIGZvciBjYXNlcyB3aGVuIHNvbWVvbmUgcGFzc2VzIGluIGEgdW5pdGxlc3MgdmFsdWUgbGlrZSB7eDogMTAwfTsgaWYgd2UgdHJ5IHNldHRpbmcgdHJhbnNsYXRlKDEwMCwgMHB4KSBpdCB3b24ndCB3b3JrLlxuXG4gICAgICAgICAgKHN0YXJ0VmFsdWUgKyBcIlwiKS5jaGFyQXQoMSkgPT09IFwiPVwiICYmIChzdGFydFZhbHVlID0gX2dldCh0YXJnZXQsIHApKTsgLy8gY2FuJ3Qgd29yayB3aXRoIHJlbGF0aXZlIHZhbHVlc1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHN0YXJ0VmFsdWUgPSBfZ2V0KHRhcmdldCwgcCk7XG4gICAgICAgIH1cblxuICAgICAgICBzdGFydE51bSA9IHBhcnNlRmxvYXQoc3RhcnRWYWx1ZSk7XG4gICAgICAgIHJlbGF0aXZlID0gdHlwZSA9PT0gXCJzdHJpbmdcIiAmJiBlbmRWYWx1ZS5jaGFyQXQoMSkgPT09IFwiPVwiICYmIGVuZFZhbHVlLnN1YnN0cigwLCAyKTtcbiAgICAgICAgcmVsYXRpdmUgJiYgKGVuZFZhbHVlID0gZW5kVmFsdWUuc3Vic3RyKDIpKTtcbiAgICAgICAgZW5kTnVtID0gcGFyc2VGbG9hdChlbmRWYWx1ZSk7XG5cbiAgICAgICAgaWYgKHAgaW4gX3Byb3BlcnR5QWxpYXNlcykge1xuICAgICAgICAgIGlmIChwID09PSBcImF1dG9BbHBoYVwiKSB7XG4gICAgICAgICAgICAvL3NwZWNpYWwgY2FzZSB3aGVyZSB3ZSBjb250cm9sIHRoZSB2aXNpYmlsaXR5IGFsb25nIHdpdGggb3BhY2l0eS4gV2Ugc3RpbGwgYWxsb3cgdGhlIG9wYWNpdHkgdmFsdWUgdG8gcGFzcyB0aHJvdWdoIGFuZCBnZXQgdHdlZW5lZC5cbiAgICAgICAgICAgIGlmIChzdGFydE51bSA9PT0gMSAmJiBfZ2V0KHRhcmdldCwgXCJ2aXNpYmlsaXR5XCIpID09PSBcImhpZGRlblwiICYmIGVuZE51bSkge1xuICAgICAgICAgICAgICAvL2lmIHZpc2liaWxpdHkgaXMgaW5pdGlhbGx5IHNldCB0byBcImhpZGRlblwiLCB3ZSBzaG91bGQgaW50ZXJwcmV0IHRoYXQgYXMgaW50ZW50IHRvIG1ha2Ugb3BhY2l0eSAwIChhIGNvbnZlbmllbmNlKVxuICAgICAgICAgICAgICBzdGFydE51bSA9IDA7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGlubGluZVByb3BzLnB1c2goXCJ2aXNpYmlsaXR5XCIsIDAsIHN0eWxlLnZpc2liaWxpdHkpO1xuXG4gICAgICAgICAgICBfYWRkTm9uVHdlZW5pbmdQVCh0aGlzLCBzdHlsZSwgXCJ2aXNpYmlsaXR5XCIsIHN0YXJ0TnVtID8gXCJpbmhlcml0XCIgOiBcImhpZGRlblwiLCBlbmROdW0gPyBcImluaGVyaXRcIiA6IFwiaGlkZGVuXCIsICFlbmROdW0pO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmIChwICE9PSBcInNjYWxlXCIgJiYgcCAhPT0gXCJ0cmFuc2Zvcm1cIikge1xuICAgICAgICAgICAgcCA9IF9wcm9wZXJ0eUFsaWFzZXNbcF07XG4gICAgICAgICAgICB+cC5pbmRleE9mKFwiLFwiKSAmJiAocCA9IHAuc3BsaXQoXCIsXCIpWzBdKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cblxuICAgICAgICBpc1RyYW5zZm9ybVJlbGF0ZWQgPSBwIGluIF90cmFuc2Zvcm1Qcm9wczsgLy8tLS0gVFJBTlNGT1JNLVJFTEFURUQgLS0tXG5cbiAgICAgICAgaWYgKGlzVHJhbnNmb3JtUmVsYXRlZCkge1xuICAgICAgICAgIHRoaXMuc3R5bGVzLnNhdmUocCk7XG4gICAgICAgICAgZmluYWxUcmFuc2Zvcm1WYWx1ZSA9IGVuZFZhbHVlOyAvLyB0aGlzIGlzIGFsd2F5cyB0aGUgc2FtZSBhcyBlbmRWYWx1ZSBleGNlcHQgd2hlbiBpdCdzIGEgdmFyKC0tKSB2YWx1ZSwgaW4gd2hpY2ggY2FzZSB3ZSBuZWVkIHRvIGNhbGN1bGF0ZSB0aGUgZW5kIHZhbHVlLlxuXG4gICAgICAgICAgaWYgKHR5cGUgPT09IFwic3RyaW5nXCIgJiYgZW5kVmFsdWUuc3Vic3RyaW5nKDAsIDYpID09PSBcInZhcigtLVwiKSB7XG4gICAgICAgICAgICBlbmRWYWx1ZSA9IF9nZXRDb21wdXRlZFByb3BlcnR5KHRhcmdldCwgZW5kVmFsdWUuc3Vic3RyaW5nKDQsIGVuZFZhbHVlLmluZGV4T2YoXCIpXCIpKSk7XG5cbiAgICAgICAgICAgIGlmIChlbmRWYWx1ZS5zdWJzdHJpbmcoMCwgNSkgPT09IFwiY2FsYyhcIikge1xuICAgICAgICAgICAgICB2YXIgb3JpZ1BlcnNwZWN0aXZlID0gdGFyZ2V0LnN0eWxlLnBlcnNwZWN0aXZlO1xuICAgICAgICAgICAgICB0YXJnZXQuc3R5bGUucGVyc3BlY3RpdmUgPSBlbmRWYWx1ZTtcbiAgICAgICAgICAgICAgZW5kVmFsdWUgPSBfZ2V0Q29tcHV0ZWRQcm9wZXJ0eSh0YXJnZXQsIFwicGVyc3BlY3RpdmVcIik7XG4gICAgICAgICAgICAgIG9yaWdQZXJzcGVjdGl2ZSA/IHRhcmdldC5zdHlsZS5wZXJzcGVjdGl2ZSA9IG9yaWdQZXJzcGVjdGl2ZSA6IF9yZW1vdmVQcm9wZXJ0eSh0YXJnZXQsIFwicGVyc3BlY3RpdmVcIik7XG4gICAgICAgICAgICB9XG5cbiAgICAgICAgICAgIGVuZE51bSA9IHBhcnNlRmxvYXQoZW5kVmFsdWUpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGlmICghdHJhbnNmb3JtUHJvcFR3ZWVuKSB7XG4gICAgICAgICAgICBjYWNoZSA9IHRhcmdldC5fZ3NhcDtcbiAgICAgICAgICAgIGNhY2hlLnJlbmRlclRyYW5zZm9ybSAmJiAhdmFycy5wYXJzZVRyYW5zZm9ybSB8fCBfcGFyc2VUcmFuc2Zvcm0odGFyZ2V0LCB2YXJzLnBhcnNlVHJhbnNmb3JtKTsgLy8gaWYsIGZvciBleGFtcGxlLCBnc2FwLnNldCguLi4ge3RyYW5zZm9ybTpcInRyYW5zbGF0ZVgoNTB2dylcIn0pLCB0aGUgX2dldCgpIGNhbGwgZG9lc24ndCBwYXJzZSB0aGUgdHJhbnNmb3JtLCB0aHVzIGNhY2hlLnJlbmRlclRyYW5zZm9ybSB3b24ndCBiZSBzZXQgeWV0IHNvIGZvcmNlIHRoZSBwYXJzaW5nIG9mIHRoZSB0cmFuc2Zvcm0gaGVyZS5cblxuICAgICAgICAgICAgc21vb3RoID0gdmFycy5zbW9vdGhPcmlnaW4gIT09IGZhbHNlICYmIGNhY2hlLnNtb290aDtcbiAgICAgICAgICAgIHRyYW5zZm9ybVByb3BUd2VlbiA9IHRoaXMuX3B0ID0gbmV3IFByb3BUd2Vlbih0aGlzLl9wdCwgc3R5bGUsIF90cmFuc2Zvcm1Qcm9wLCAwLCAxLCBjYWNoZS5yZW5kZXJUcmFuc2Zvcm0sIGNhY2hlLCAwLCAtMSk7IC8vdGhlIGZpcnN0IHRpbWUgdGhyb3VnaCwgY3JlYXRlIHRoZSByZW5kZXJpbmcgUHJvcFR3ZWVuIHNvIHRoYXQgaXQgcnVucyBMQVNUIChpbiB0aGUgbGlua2VkIGxpc3QsIHdlIGtlZXAgYWRkaW5nIHRvIHRoZSBiZWdpbm5pbmcpXG5cbiAgICAgICAgICAgIHRyYW5zZm9ybVByb3BUd2Vlbi5kZXAgPSAxOyAvL2ZsYWcgaXQgYXMgZGVwZW5kZW50IHNvIHRoYXQgaWYgdGhpbmdzIGdldCBraWxsZWQvb3ZlcndyaXR0ZW4gYW5kIHRoaXMgaXMgdGhlIG9ubHkgUHJvcFR3ZWVuIGxlZnQsIHdlIGNhbiBzYWZlbHkga2lsbCB0aGUgd2hvbGUgdHdlZW4uXG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKHAgPT09IFwic2NhbGVcIikge1xuICAgICAgICAgICAgdGhpcy5fcHQgPSBuZXcgUHJvcFR3ZWVuKHRoaXMuX3B0LCBjYWNoZSwgXCJzY2FsZVlcIiwgY2FjaGUuc2NhbGVZLCAocmVsYXRpdmUgPyBfcGFyc2VSZWxhdGl2ZShjYWNoZS5zY2FsZVksIHJlbGF0aXZlICsgZW5kTnVtKSA6IGVuZE51bSkgLSBjYWNoZS5zY2FsZVkgfHwgMCwgX3JlbmRlckNTU1Byb3ApO1xuICAgICAgICAgICAgdGhpcy5fcHQudSA9IDA7XG4gICAgICAgICAgICBwcm9wcy5wdXNoKFwic2NhbGVZXCIsIHApO1xuICAgICAgICAgICAgcCArPSBcIlhcIjtcbiAgICAgICAgICB9IGVsc2UgaWYgKHAgPT09IFwidHJhbnNmb3JtT3JpZ2luXCIpIHtcbiAgICAgICAgICAgIGlubGluZVByb3BzLnB1c2goX3RyYW5zZm9ybU9yaWdpblByb3AsIDAsIHN0eWxlW190cmFuc2Zvcm1PcmlnaW5Qcm9wXSk7XG4gICAgICAgICAgICBlbmRWYWx1ZSA9IF9jb252ZXJ0S2V5d29yZHNUb1BlcmNlbnRhZ2VzKGVuZFZhbHVlKTsgLy9pbiBjYXNlIHNvbWV0aGluZyBsaWtlIFwibGVmdCB0b3BcIiBvciBcImJvdHRvbSByaWdodFwiIGlzIHBhc3NlZCBpbi4gQ29udmVydCB0byBwZXJjZW50YWdlcy5cblxuICAgICAgICAgICAgaWYgKGNhY2hlLnN2Zykge1xuICAgICAgICAgICAgICBfYXBwbHlTVkdPcmlnaW4odGFyZ2V0LCBlbmRWYWx1ZSwgMCwgc21vb3RoLCAwLCB0aGlzKTtcbiAgICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICAgIGVuZFVuaXQgPSBwYXJzZUZsb2F0KGVuZFZhbHVlLnNwbGl0KFwiIFwiKVsyXSkgfHwgMDsgLy9oYW5kbGUgdGhlIHpPcmlnaW4gc2VwYXJhdGVseSFcblxuICAgICAgICAgICAgICBlbmRVbml0ICE9PSBjYWNoZS56T3JpZ2luICYmIF9hZGROb25Ud2VlbmluZ1BUKHRoaXMsIGNhY2hlLCBcInpPcmlnaW5cIiwgY2FjaGUuek9yaWdpbiwgZW5kVW5pdCk7XG5cbiAgICAgICAgICAgICAgX2FkZE5vblR3ZWVuaW5nUFQodGhpcywgc3R5bGUsIHAsIF9maXJzdFR3b09ubHkoc3RhcnRWYWx1ZSksIF9maXJzdFR3b09ubHkoZW5kVmFsdWUpKTtcbiAgICAgICAgICAgIH1cblxuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgfSBlbHNlIGlmIChwID09PSBcInN2Z09yaWdpblwiKSB7XG4gICAgICAgICAgICBfYXBwbHlTVkdPcmlnaW4odGFyZ2V0LCBlbmRWYWx1ZSwgMSwgc21vb3RoLCAwLCB0aGlzKTtcblxuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgfSBlbHNlIGlmIChwIGluIF9yb3RhdGlvbmFsUHJvcGVydGllcykge1xuICAgICAgICAgICAgX2FkZFJvdGF0aW9uYWxQcm9wVHdlZW4odGhpcywgY2FjaGUsIHAsIHN0YXJ0TnVtLCByZWxhdGl2ZSA/IF9wYXJzZVJlbGF0aXZlKHN0YXJ0TnVtLCByZWxhdGl2ZSArIGVuZFZhbHVlKSA6IGVuZFZhbHVlKTtcblxuICAgICAgICAgICAgY29udGludWU7XG4gICAgICAgICAgfSBlbHNlIGlmIChwID09PSBcInNtb290aE9yaWdpblwiKSB7XG4gICAgICAgICAgICBfYWRkTm9uVHdlZW5pbmdQVCh0aGlzLCBjYWNoZSwgXCJzbW9vdGhcIiwgY2FjaGUuc21vb3RoLCBlbmRWYWx1ZSk7XG5cbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgIH0gZWxzZSBpZiAocCA9PT0gXCJmb3JjZTNEXCIpIHtcbiAgICAgICAgICAgIGNhY2hlW3BdID0gZW5kVmFsdWU7XG4gICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHAgPT09IFwidHJhbnNmb3JtXCIpIHtcbiAgICAgICAgICAgIF9hZGRSYXdUcmFuc2Zvcm1QVHModGhpcywgZW5kVmFsdWUsIHRhcmdldCk7XG5cbiAgICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmICghKHAgaW4gc3R5bGUpKSB7XG4gICAgICAgICAgcCA9IF9jaGVja1Byb3BQcmVmaXgocCkgfHwgcDtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChpc1RyYW5zZm9ybVJlbGF0ZWQgfHwgKGVuZE51bSB8fCBlbmROdW0gPT09IDApICYmIChzdGFydE51bSB8fCBzdGFydE51bSA9PT0gMCkgJiYgIV9jb21wbGV4RXhwLnRlc3QoZW5kVmFsdWUpICYmIHAgaW4gc3R5bGUpIHtcbiAgICAgICAgICBzdGFydFVuaXQgPSAoc3RhcnRWYWx1ZSArIFwiXCIpLnN1YnN0cigoc3RhcnROdW0gKyBcIlwiKS5sZW5ndGgpO1xuICAgICAgICAgIGVuZE51bSB8fCAoZW5kTnVtID0gMCk7IC8vIHByb3RlY3QgYWdhaW5zdCBOYU5cblxuICAgICAgICAgIGVuZFVuaXQgPSBnZXRVbml0KGVuZFZhbHVlKSB8fCAocCBpbiBfY29uZmlnLnVuaXRzID8gX2NvbmZpZy51bml0c1twXSA6IHN0YXJ0VW5pdCk7XG4gICAgICAgICAgc3RhcnRVbml0ICE9PSBlbmRVbml0ICYmIChzdGFydE51bSA9IF9jb252ZXJ0VG9Vbml0KHRhcmdldCwgcCwgc3RhcnRWYWx1ZSwgZW5kVW5pdCkpO1xuICAgICAgICAgIHRoaXMuX3B0ID0gbmV3IFByb3BUd2Vlbih0aGlzLl9wdCwgaXNUcmFuc2Zvcm1SZWxhdGVkID8gY2FjaGUgOiBzdHlsZSwgcCwgc3RhcnROdW0sIChyZWxhdGl2ZSA/IF9wYXJzZVJlbGF0aXZlKHN0YXJ0TnVtLCByZWxhdGl2ZSArIGVuZE51bSkgOiBlbmROdW0pIC0gc3RhcnROdW0sICFpc1RyYW5zZm9ybVJlbGF0ZWQgJiYgKGVuZFVuaXQgPT09IFwicHhcIiB8fCBwID09PSBcInpJbmRleFwiKSAmJiB2YXJzLmF1dG9Sb3VuZCAhPT0gZmFsc2UgPyBfcmVuZGVyUm91bmRlZENTU1Byb3AgOiBfcmVuZGVyQ1NTUHJvcCk7XG4gICAgICAgICAgdGhpcy5fcHQudSA9IGVuZFVuaXQgfHwgMDtcblxuICAgICAgICAgIGlmIChpc1RyYW5zZm9ybVJlbGF0ZWQgJiYgZmluYWxUcmFuc2Zvcm1WYWx1ZSAhPT0gZW5kVmFsdWUpIHtcbiAgICAgICAgICAgIHRoaXMuX3B0LmIgPSBzdGFydFZhbHVlO1xuICAgICAgICAgICAgdGhpcy5fcHQuZSA9IGZpbmFsVHJhbnNmb3JtVmFsdWU7XG4gICAgICAgICAgICB0aGlzLl9wdC5yID0gX3JlbmRlckNTU1Byb3BXaXRoQmVnaW5uaW5nQW5kRW5kO1xuICAgICAgICAgIH0gZWxzZSBpZiAoc3RhcnRVbml0ICE9PSBlbmRVbml0ICYmIGVuZFVuaXQgIT09IFwiJVwiKSB7XG4gICAgICAgICAgICAvL3doZW4gdGhlIHR3ZWVuIGdvZXMgYWxsIHRoZSB3YXkgYmFjayB0byB0aGUgYmVnaW5uaW5nLCB3ZSBuZWVkIHRvIHJldmVydCBpdCB0byB0aGUgT0xEL09SSUdJTkFMIHZhbHVlICh3aXRoIHRob3NlIHVuaXRzKS4gV2UgcmVjb3JkIHRoYXQgYXMgYSBcImJcIiAoYmVnaW5uaW5nKSBwcm9wZXJ0eSBhbmQgcG9pbnQgdG8gYSByZW5kZXIgbWV0aG9kIHRoYXQgaGFuZGxlcyB0aGF0LiAocGVyZm9ybWFuY2Ugb3B0aW1pemF0aW9uKVxuICAgICAgICAgICAgdGhpcy5fcHQuYiA9IHN0YXJ0VmFsdWU7XG4gICAgICAgICAgICB0aGlzLl9wdC5yID0gX3JlbmRlckNTU1Byb3BXaXRoQmVnaW5uaW5nO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmICghKHAgaW4gc3R5bGUpKSB7XG4gICAgICAgICAgaWYgKHAgaW4gdGFyZ2V0KSB7XG4gICAgICAgICAgICAvL21heWJlIGl0J3Mgbm90IGEgc3R5bGUgLSBpdCBjb3VsZCBiZSBhIHByb3BlcnR5IGFkZGVkIGRpcmVjdGx5IHRvIGFuIGVsZW1lbnQgaW4gd2hpY2ggY2FzZSB3ZSdsbCB0cnkgdG8gYW5pbWF0ZSB0aGF0LlxuICAgICAgICAgICAgdGhpcy5hZGQodGFyZ2V0LCBwLCBzdGFydFZhbHVlIHx8IHRhcmdldFtwXSwgcmVsYXRpdmUgPyByZWxhdGl2ZSArIGVuZFZhbHVlIDogZW5kVmFsdWUsIGluZGV4LCB0YXJnZXRzKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKHAgIT09IFwicGFyc2VUcmFuc2Zvcm1cIikge1xuICAgICAgICAgICAgX21pc3NpbmdQbHVnaW4ocCwgZW5kVmFsdWUpO1xuXG4gICAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgX3R3ZWVuQ29tcGxleENTU1N0cmluZy5jYWxsKHRoaXMsIHRhcmdldCwgcCwgc3RhcnRWYWx1ZSwgcmVsYXRpdmUgPyByZWxhdGl2ZSArIGVuZFZhbHVlIDogZW5kVmFsdWUpO1xuICAgICAgICB9XG5cbiAgICAgICAgaXNUcmFuc2Zvcm1SZWxhdGVkIHx8IChwIGluIHN0eWxlID8gaW5saW5lUHJvcHMucHVzaChwLCAwLCBzdHlsZVtwXSkgOiB0eXBlb2YgdGFyZ2V0W3BdID09PSBcImZ1bmN0aW9uXCIgPyBpbmxpbmVQcm9wcy5wdXNoKHAsIDIsIHRhcmdldFtwXSgpKSA6IGlubGluZVByb3BzLnB1c2gocCwgMSwgc3RhcnRWYWx1ZSB8fCB0YXJnZXRbcF0pKTtcbiAgICAgICAgcHJvcHMucHVzaChwKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBoYXNQcmlvcml0eSAmJiBfc29ydFByb3BUd2VlbnNCeVByaW9yaXR5KHRoaXMpO1xuICB9LFxuICByZW5kZXI6IGZ1bmN0aW9uIHJlbmRlcihyYXRpbywgZGF0YSkge1xuICAgIGlmIChkYXRhLnR3ZWVuLl90aW1lIHx8ICFfcmV2ZXJ0aW5nKCkpIHtcbiAgICAgIHZhciBwdCA9IGRhdGEuX3B0O1xuXG4gICAgICB3aGlsZSAocHQpIHtcbiAgICAgICAgcHQucihyYXRpbywgcHQuZCk7XG4gICAgICAgIHB0ID0gcHQuX25leHQ7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGRhdGEuc3R5bGVzLnJldmVydCgpO1xuICAgIH1cbiAgfSxcbiAgZ2V0OiBfZ2V0LFxuICBhbGlhc2VzOiBfcHJvcGVydHlBbGlhc2VzLFxuICBnZXRTZXR0ZXI6IGZ1bmN0aW9uIGdldFNldHRlcih0YXJnZXQsIHByb3BlcnR5LCBwbHVnaW4pIHtcbiAgICAvL3JldHVybnMgYSBzZXR0ZXIgZnVuY3Rpb24gdGhhdCBhY2NlcHRzIHRhcmdldCwgcHJvcGVydHksIHZhbHVlIGFuZCBhcHBsaWVzIGl0IGFjY29yZGluZ2x5LiBSZW1lbWJlciwgcHJvcGVydGllcyBsaWtlIFwieFwiIGFyZW4ndCBhcyBzaW1wbGUgYXMgdGFyZ2V0LnN0eWxlLnByb3BlcnR5ID0gdmFsdWUgYmVjYXVzZSB0aGV5J3ZlIGdvdCB0byBiZSBhcHBsaWVkIHRvIGEgcHJveHkgb2JqZWN0IGFuZCB0aGVuIG1lcmdlZCBpbnRvIGEgdHJhbnNmb3JtIHN0cmluZyBpbiBhIHJlbmRlcmVyLlxuICAgIHZhciBwID0gX3Byb3BlcnR5QWxpYXNlc1twcm9wZXJ0eV07XG4gICAgcCAmJiBwLmluZGV4T2YoXCIsXCIpIDwgMCAmJiAocHJvcGVydHkgPSBwKTtcbiAgICByZXR1cm4gcHJvcGVydHkgaW4gX3RyYW5zZm9ybVByb3BzICYmIHByb3BlcnR5ICE9PSBfdHJhbnNmb3JtT3JpZ2luUHJvcCAmJiAodGFyZ2V0Ll9nc2FwLnggfHwgX2dldCh0YXJnZXQsIFwieFwiKSkgPyBwbHVnaW4gJiYgX3JlY2VudFNldHRlclBsdWdpbiA9PT0gcGx1Z2luID8gcHJvcGVydHkgPT09IFwic2NhbGVcIiA/IF9zZXR0ZXJTY2FsZSA6IF9zZXR0ZXJUcmFuc2Zvcm0gOiAoX3JlY2VudFNldHRlclBsdWdpbiA9IHBsdWdpbiB8fCB7fSkgJiYgKHByb3BlcnR5ID09PSBcInNjYWxlXCIgPyBfc2V0dGVyU2NhbGVXaXRoUmVuZGVyIDogX3NldHRlclRyYW5zZm9ybVdpdGhSZW5kZXIpIDogdGFyZ2V0LnN0eWxlICYmICFfaXNVbmRlZmluZWQodGFyZ2V0LnN0eWxlW3Byb3BlcnR5XSkgPyBfc2V0dGVyQ1NTU3R5bGUgOiB+cHJvcGVydHkuaW5kZXhPZihcIi1cIikgPyBfc2V0dGVyQ1NTUHJvcCA6IF9nZXRTZXR0ZXIodGFyZ2V0LCBwcm9wZXJ0eSk7XG4gIH0sXG4gIGNvcmU6IHtcbiAgICBfcmVtb3ZlUHJvcGVydHk6IF9yZW1vdmVQcm9wZXJ0eSxcbiAgICBfZ2V0TWF0cml4OiBfZ2V0TWF0cml4XG4gIH1cbn07XG5nc2FwLnV0aWxzLmNoZWNrUHJlZml4ID0gX2NoZWNrUHJvcFByZWZpeDtcbmdzYXAuY29yZS5nZXRTdHlsZVNhdmVyID0gX2dldFN0eWxlU2F2ZXI7XG5cbihmdW5jdGlvbiAocG9zaXRpb25BbmRTY2FsZSwgcm90YXRpb24sIG90aGVycywgYWxpYXNlcykge1xuICB2YXIgYWxsID0gX2ZvckVhY2hOYW1lKHBvc2l0aW9uQW5kU2NhbGUgKyBcIixcIiArIHJvdGF0aW9uICsgXCIsXCIgKyBvdGhlcnMsIGZ1bmN0aW9uIChuYW1lKSB7XG4gICAgX3RyYW5zZm9ybVByb3BzW25hbWVdID0gMTtcbiAgfSk7XG5cbiAgX2ZvckVhY2hOYW1lKHJvdGF0aW9uLCBmdW5jdGlvbiAobmFtZSkge1xuICAgIF9jb25maWcudW5pdHNbbmFtZV0gPSBcImRlZ1wiO1xuICAgIF9yb3RhdGlvbmFsUHJvcGVydGllc1tuYW1lXSA9IDE7XG4gIH0pO1xuXG4gIF9wcm9wZXJ0eUFsaWFzZXNbYWxsWzEzXV0gPSBwb3NpdGlvbkFuZFNjYWxlICsgXCIsXCIgKyByb3RhdGlvbjtcblxuICBfZm9yRWFjaE5hbWUoYWxpYXNlcywgZnVuY3Rpb24gKG5hbWUpIHtcbiAgICB2YXIgc3BsaXQgPSBuYW1lLnNwbGl0KFwiOlwiKTtcbiAgICBfcHJvcGVydHlBbGlhc2VzW3NwbGl0WzFdXSA9IGFsbFtzcGxpdFswXV07XG4gIH0pO1xufSkoXCJ4LHkseixzY2FsZSxzY2FsZVgsc2NhbGVZLHhQZXJjZW50LHlQZXJjZW50XCIsIFwicm90YXRpb24scm90YXRpb25YLHJvdGF0aW9uWSxza2V3WCxza2V3WVwiLCBcInRyYW5zZm9ybSx0cmFuc2Zvcm1PcmlnaW4sc3ZnT3JpZ2luLGZvcmNlM0Qsc21vb3RoT3JpZ2luLHRyYW5zZm9ybVBlcnNwZWN0aXZlXCIsIFwiMDp0cmFuc2xhdGVYLDE6dHJhbnNsYXRlWSwyOnRyYW5zbGF0ZVosODpyb3RhdGUsODpyb3RhdGlvblosODpyb3RhdGVaLDk6cm90YXRlWCwxMDpyb3RhdGVZXCIpO1xuXG5fZm9yRWFjaE5hbWUoXCJ4LHkseix0b3AscmlnaHQsYm90dG9tLGxlZnQsd2lkdGgsaGVpZ2h0LGZvbnRTaXplLHBhZGRpbmcsbWFyZ2luLHBlcnNwZWN0aXZlXCIsIGZ1bmN0aW9uIChuYW1lKSB7XG4gIF9jb25maWcudW5pdHNbbmFtZV0gPSBcInB4XCI7XG59KTtcblxuZ3NhcC5yZWdpc3RlclBsdWdpbihDU1NQbHVnaW4pO1xuZXhwb3J0IHsgQ1NTUGx1Z2luIGFzIGRlZmF1bHQsIF9nZXRCQm94LCBfY3JlYXRlRWxlbWVudCwgX2NoZWNrUHJvcFByZWZpeCBhcyBjaGVja1ByZWZpeCB9OyIsICJpbXBvcnQgeyBnc2FwLCBQb3dlcjAsIFBvd2VyMSwgUG93ZXIyLCBQb3dlcjMsIFBvd2VyNCwgTGluZWFyLCBRdWFkLCBDdWJpYywgUXVhcnQsIFF1aW50LCBTdHJvbmcsIEVsYXN0aWMsIEJhY2ssIFN0ZXBwZWRFYXNlLCBCb3VuY2UsIFNpbmUsIEV4cG8sIENpcmMsIFR3ZWVuTGl0ZSwgVGltZWxpbmVMaXRlLCBUaW1lbGluZU1heCB9IGZyb20gXCIuL2dzYXAtY29yZS5qc1wiO1xuaW1wb3J0IHsgQ1NTUGx1Z2luIH0gZnJvbSBcIi4vQ1NTUGx1Z2luLmpzXCI7XG52YXIgZ3NhcFdpdGhDU1MgPSBnc2FwLnJlZ2lzdGVyUGx1Z2luKENTU1BsdWdpbikgfHwgZ3NhcCxcbiAgICAvLyB0byBwcm90ZWN0IGZyb20gdHJlZSBzaGFraW5nXG5Ud2Vlbk1heFdpdGhDU1MgPSBnc2FwV2l0aENTUy5jb3JlLlR3ZWVuO1xuZXhwb3J0IHsgZ3NhcFdpdGhDU1MgYXMgZ3NhcCwgZ3NhcFdpdGhDU1MgYXMgZGVmYXVsdCwgQ1NTUGx1Z2luLCBUd2Vlbk1heFdpdGhDU1MgYXMgVHdlZW5NYXgsIFR3ZWVuTGl0ZSwgVGltZWxpbmVNYXgsIFRpbWVsaW5lTGl0ZSwgUG93ZXIwLCBQb3dlcjEsIFBvd2VyMiwgUG93ZXIzLCBQb3dlcjQsIExpbmVhciwgUXVhZCwgQ3ViaWMsIFF1YXJ0LCBRdWludCwgU3Ryb25nLCBFbGFzdGljLCBCYWNrLCBTdGVwcGVkRWFzZSwgQm91bmNlLCBTaW5lLCBFeHBvLCBDaXJjIH07IiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAncGlja3VwJ1xuICB8ICdmb2xkZXInXG4gIHwgJ2Rpc2NhcmQnXG4gIHwgJ3N0YW1wJ1xuICB8ICd0b29sJ1xuICB8ICdiYWRnZSdcbiAgfCAndGljaydcbiAgfCAnZXJyb3InXG4gIHwgJ2NvbXBsZXRlJztcblxuY29uc3QgU0ZYX1RSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL25ld3Nyb29tX2JnbS5tcDMnLFxuICBwaWNrdXA6ICdhc3NldHMvYXVkaW8vc2Z4X3BhcGVyX3BpY2t1cC53YXYnLFxuICBmb2xkZXI6ICdhc3NldHMvYXVkaW8vc2Z4X2ZvbGRlcl9zbmFwLndhdicsXG4gIGRpc2NhcmQ6ICdhc3NldHMvYXVkaW8vc2Z4X2Rpc2NhcmQud2F2JyxcbiAgc3RhbXA6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YW1wLndhdicsXG4gIHRvb2w6ICdhc3NldHMvYXVkaW8vc2Z4X3Rvb2xfdG9nZ2xlLndhdicsXG4gIGJhZGdlOiAnYXNzZXRzL2F1ZGlvL3NmeF9iYWRnZS53YXYnLFxuICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF90aWNrLndhdicsXG4gIGVycm9yOiAnYXNzZXRzL2F1ZGlvL3NmeF9lcnJvci53YXYnLFxuICBjb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfY29tcGxldGUud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBEZXNrQXVkaW8ge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbG9hZGluZ1Byb21pc2U6IFByb21pc2U8dm9pZD4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnc2lnbmFsX2JyaWVmaW5nX2Rlc2tfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkaW5nUHJvbWlzZSkge1xuICAgICAgdGhpcy5sb2FkaW5nUHJvbWlzZSA9IHRoaXMuYXVkaW9cbiAgICAgICAgLmxvYWQoU0ZYX1RSQUNLUylcbiAgICAgICAgLnRoZW4oKCkgPT4ge1xuICAgICAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCAmJiAhdGhpcy5hdWRpby5pc011dGVkKCkpIHtcbiAgICAgICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pXG4gICAgICAgIC5jYXRjaCgoKSA9PiB7XG4gICAgICAgICAgLy8gQXVkaW8gbG9hZCBmYWlsdXJlcyBtdXN0IG5ldmVyIGJsb2NrIGdhbWVwbGF5XG4gICAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5sb2FkZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCAmJiAhdGhpcy5hdWRpby5pc011dGVkKCkpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDQwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheShrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCB7XG4gICAgICB2b2x1bWU6IG9wdHM/LnZvbHVtZSA/PyAwLjc4LFxuICAgICAgaml0dGVyOiBvcHRzPy5qaXR0ZXIgPz8gMC4wNCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGNvbnN0IG5leHRNdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIGlmICghbmV4dE11dGVkICYmIHRoaXMubG9hZGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDMwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG5leHRNdXRlZDtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW50ZXJmYWNlIERlc2tQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogc3RyaW5nO1xuICByb3RhdGlvbjogbnVtYmVyO1xuICB2Um90OiBudW1iZXI7XG4gIHNoYXBlOiAnY2lyY2xlJyB8ICdyZWN0Jztcbn1cblxuaW50ZXJmYWNlIER1c3RNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIERlc2tDYW52YXMge1xuICBwcml2YXRlIGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQ7XG4gIHByaXZhdGUgY3R4OiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7XG4gIHByaXZhdGUgYmdJbWc6IEhUTUxJbWFnZUVsZW1lbnQ7XG4gIHByaXZhdGUgYmdSZWFkeSA9IGZhbHNlO1xuICBwcml2YXRlIHdpZHRoID0gMTI4MDtcbiAgcHJpdmF0ZSBoZWlnaHQgPSA3MjA7XG4gIHByaXZhdGUgZHByID0gMTtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IERlc2tQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgbW90ZXM6IER1c3RNb3RlW10gPSBbXTtcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyOiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhczogSFRNTENhbnZhc0VsZW1lbnQpIHtcbiAgICB0aGlzLmNhbnZhcyA9IGNhbnZhcztcbiAgICBjb25zdCBjdHggPSBjYW52YXMuZ2V0Q29udGV4dCgnMmQnKTtcbiAgICBpZiAoIWN0eCkge1xuICAgICAgdGhyb3cgbmV3IEVycm9yKCdDb3VsZCBub3QgaW5pdGlhbGl6ZSAyRCBjYW52YXMgY29udGV4dCcpO1xuICAgIH1cbiAgICB0aGlzLmN0eCA9IGN0eDtcblxuICAgIHRoaXMuYmdJbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICB0aGlzLmJnSW1nLm9ubG9hZCA9ICgpID0+IHtcbiAgICAgIHRoaXMuYmdSZWFkeSA9IHRydWU7XG4gICAgfTtcbiAgICB0aGlzLmJnSW1nLnNyYyA9ICdhc3NldHMvYmFja2dyb3VuZHMvZWRpdG9yaWFsX2Rlc2sucG5nJztcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjQ7IGkrKykge1xuICAgICAgdGhpcy5tb3Rlcy5wdXNoKHtcbiAgICAgICAgeDogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMDA4LFxuICAgICAgICB2eTogLTAuMDAzIC0gTWF0aC5yYW5kb20oKSAqIDAuMDA2LFxuICAgICAgICByOiAxLjIgKyBNYXRoLnJhbmRvbSgpICogMi4yLFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKCkgPT4gdGhpcy5yZXNpemUoKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB0aGlzLnJlc2l6ZSgpO1xuICB9XG5cbiAgcHVibGljIHJlc2l6ZSgpOiB2b2lkIHtcbiAgICB0aGlzLndpZHRoID0gTWF0aC5tYXgoMSwgd2luZG93LmlubmVyV2lkdGgpO1xuICAgIHRoaXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgd2luZG93LmlubmVySGVpZ2h0KTtcbiAgICB0aGlzLmRwciA9IE1hdGgubWluKHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDEsIDIpO1xuICAgIHRoaXMuY2FudmFzLndpZHRoID0gTWF0aC5mbG9vcih0aGlzLndpZHRoICogdGhpcy5kcHIpO1xuICAgIHRoaXMuY2FudmFzLmhlaWdodCA9IE1hdGguZmxvb3IodGhpcy5oZWlnaHQgKiB0aGlzLmRwcik7XG4gICAgdGhpcy5jYW52YXMuc3R5bGUud2lkdGggPSBgJHt0aGlzLndpZHRofXB4YDtcbiAgICB0aGlzLmNhbnZhcy5zdHlsZS5oZWlnaHQgPSBgJHt0aGlzLmhlaWdodH1weGA7XG4gICAgdGhpcy5jdHguc2V0VHJhbnNmb3JtKHRoaXMuZHByLCAwLCAwLCB0aGlzLmRwciwgMCwgMCk7XG4gIH1cblxuICBwdWJsaWMgc3Bhd25CdXJzdChcbiAgICBjbGllbnRYOiBudW1iZXIsXG4gICAgY2xpZW50WTogbnVtYmVyLFxuICAgIGtpbmQ6ICdzdGFtcCcgfCAnZm9sZGVyJyB8ICdkaXNjYXJkJyB8ICdjb25mZXR0aSdcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY291bnQgPSBraW5kID09PSAnY29uZmV0dGknID8gMzYgOiBraW5kID09PSAnc3RhbXAnID8gMTggOiAxMjtcbiAgICBjb25zdCBwYWxldHRlczogUmVjb3JkPHR5cGVvZiBraW5kLCBzdHJpbmdbXT4gPSB7XG4gICAgICBzdGFtcDogWycjYzgyMzMzJywgJyM5ZTFjMjgnLCAnI2U1NTM1MycsICcjZjVjMmM3J10sXG4gICAgICBmb2xkZXI6IFsnI2Q0YTQzOCcsICcjZjJjZjc1JywgJyMyYzZlNjMnLCAnI2Y3ZjFlMSddLFxuICAgICAgZGlzY2FyZDogWycjOTRhM2I4JywgJyNjYmQ1ZTEnLCAnIzY0NzQ4YiddLFxuICAgICAgY29uZmV0dGk6IFsnI2Q0YTQzOCcsICcjMmM2ZTYzJywgJyMxZjRlNzknLCAnI2M4MjMzMycsICcjZjhmYWZjJ10sXG4gICAgfTtcbiAgICBjb25zdCBjb2xvcnMgPSBwYWxldHRlc1traW5kXTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC41O1xuICAgICAgY29uc3Qgc3BlZWQgPVxuICAgICAgICBraW5kID09PSAnY29uZmV0dGknXG4gICAgICAgICAgPyAxMjAgKyBNYXRoLnJhbmRvbSgpICogMjQwXG4gICAgICAgICAgOiBraW5kID09PSAnc3RhbXAnXG4gICAgICAgICAgICA/IDUwICsgTWF0aC5yYW5kb20oKSAqIDE0MFxuICAgICAgICAgICAgOiA0MCArIE1hdGgucmFuZG9tKCkgKiAxMTA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeDogY2xpZW50WCxcbiAgICAgICAgeTogY2xpZW50WSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nbGUpICogc3BlZWQgLSAoa2luZCA9PT0gJ2NvbmZldHRpJyA/IDkwIDogMjApLFxuICAgICAgICBzaXplOiBraW5kID09PSAnY29uZmV0dGknID8gNSArIE1hdGgucmFuZG9tKCkgKiA1IDogMyArIE1hdGgucmFuZG9tKCkgKiA0LFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZToga2luZCA9PT0gJ2NvbmZldHRpJyA/IDEuMSArIE1hdGgucmFuZG9tKCkgKiAwLjUgOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUsXG4gICAgICAgIGNvbG9yOiBjb2xvcnNbaSAlIGNvbG9ycy5sZW5ndGhdLFxuICAgICAgICByb3RhdGlvbjogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgICB2Um90OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA4LFxuICAgICAgICBzaGFwZToga2luZCA9PT0gJ2NvbmZldHRpJyB8fCBraW5kID09PSAnZm9sZGVyJyA/ICdyZWN0JyA6ICdjaXJjbGUnLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXAoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1pbihNYXRoLm1heChkdCwgMCksIDAuMSk7XG4gICAgdGhpcy5lbGFwc2VkICs9IGNsYW1wZWQ7XG5cbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5tb3Rlcykge1xuICAgICAgbS54ICs9IG0udnggKiBjbGFtcGVkO1xuICAgICAgbS55ICs9IG0udnkgKiBjbGFtcGVkO1xuICAgICAgaWYgKG0ueCA8IC0wLjA1KSBtLnggPSAxLjA1O1xuICAgICAgaWYgKG0ueCA+IDEuMDUpIG0ueCA9IC0wLjA1O1xuICAgICAgaWYgKG0ueSA8IC0wLjA1KSBtLnkgPSAxLjA1O1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMucGFydGljbGVzW2ldO1xuICAgICAgcC5saWZlICs9IGNsYW1wZWQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBjbGFtcGVkO1xuICAgICAgcC55ICs9IHAudnkgKiBjbGFtcGVkO1xuICAgICAgcC52eSArPSAyNjAgKiBjbGFtcGVkO1xuICAgICAgcC52eCAqPSAwLjk2O1xuICAgICAgcC5yb3RhdGlvbiArPSBwLnZSb3QgKiBjbGFtcGVkO1xuICAgICAgcC5hbHBoYSA9IDEgLSBwLmxpZmUgLyBwLm1heExpZmU7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCBjdHggPSB0aGlzLmN0eDtcbiAgICBjb25zdCB3ID0gdGhpcy53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5oZWlnaHQ7XG5cbiAgICAvLyBGYWxsYmFjayB3YXJtIHdhbG51dCB0b25lIGJlZm9yZSBiYWNrZ3JvdW5kIGltYWdlIGZpbmlzaGVzIGRlY29kaW5nXG4gICAgY3R4LmZpbGxTdHlsZSA9ICcjM2QyODFhJztcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICBpZiAodGhpcy5iZ1JlYWR5ICYmIHRoaXMuYmdJbWcubmF0dXJhbFdpZHRoID4gMCkge1xuICAgICAgY29uc3QgaW1nUmF0aW8gPSB0aGlzLmJnSW1nLm5hdHVyYWxXaWR0aCAvIHRoaXMuYmdJbWcubmF0dXJhbEhlaWdodDtcbiAgICAgIGNvbnN0IHZpZXdSYXRpbyA9IHcgLyBoO1xuICAgICAgbGV0IGRyYXdXID0gdztcbiAgICAgIGxldCBkcmF3SCA9IGg7XG4gICAgICBsZXQgZHJhd1ggPSAwO1xuICAgICAgbGV0IGRyYXdZID0gMDtcbiAgICAgIGlmICh2aWV3UmF0aW8gPiBpbWdSYXRpbykge1xuICAgICAgICBkcmF3SCA9IHcgLyBpbWdSYXRpbztcbiAgICAgICAgZHJhd1kgPSAoaCAtIGRyYXdIKSAqIDAuNTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGRyYXdXID0gaCAqIGltZ1JhdGlvO1xuICAgICAgICBkcmF3WCA9ICh3IC0gZHJhd1cpICogMC41O1xuICAgICAgfVxuICAgICAgY3R4LmRyYXdJbWFnZSh0aGlzLmJnSW1nLCBkcmF3WCwgZHJhd1ksIGRyYXdXLCBkcmF3SCk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIHdhcm0gb3ZlcmhlYWQgZWRpdG9yaWFsIGxhbXAgYnJlYXRoaW5nIGdsb3dcbiAgICBjb25zdCBsYW1wUHVsc2UgPSAwLjA4ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMC45KSAqIDAuMDI7XG4gICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCh3ICogMC41LCBoICogMC4xOCwgMjAsIHcgKiAwLjUsIGggKiAwLjQ1LCBNYXRoLm1heCh3LCBoKSAqIDAuNzUpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsIGByZ2JhKDI1NSwgMjMyLCAxODUsICR7bGFtcFB1bHNlfSlgKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjY1LCAncmdiYSgxOCwgMjQsIDM0LCAwLjA4KScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDEyLCAxNCwgMjAsIDAuNDIpJyk7XG4gICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgY3R4LmZpbGxSZWN0KDAsIDAsIHcsIGgpO1xuXG4gICAgLy8gU3VidGxlIGRyaWZ0aW5nIHdhcm0gZHVzdCBtb3Rlc1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLm1vdGVzKSB7XG4gICAgICBjb25zdCBhID0gMC4xMiArIDAuMSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuNCArIG0ucGhhc2UpO1xuICAgICAgY3R4LmZpbGxTdHlsZSA9IGByZ2JhKDI1NSwgMjQxLCAyMDgsICR7YS50b0ZpeGVkKDMpfSlgO1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhtLnggKiB3LCBtLnkgKiBoLCBtLnIsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsKCk7XG4gICAgfVxuXG4gICAgLy8gQWN0aW9uIHBhcnRpY2xlcyAoaW5rIGJ1cnN0cywgZm9sZGVyIHNwYXJrbGVzLCBiYWRnZSBjb25mZXR0aSlcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wYXJ0aWNsZXMpIHtcbiAgICAgIGN0eC5zYXZlKCk7XG4gICAgICBjdHguZ2xvYmFsQWxwaGEgPSBNYXRoLm1heCgwLCBwLmFscGhhKTtcbiAgICAgIGN0eC50cmFuc2xhdGUocC54LCBwLnkpO1xuICAgICAgY3R4LnJvdGF0ZShwLnJvdGF0aW9uKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBwLmNvbG9yO1xuICAgICAgaWYgKHAuc2hhcGUgPT09ICdyZWN0Jykge1xuICAgICAgICBjdHguZmlsbFJlY3QoLXAuc2l6ZSAqIDAuNiwgLXAuc2l6ZSAqIDAuMzUsIHAuc2l6ZSAqIDEuMiwgcC5zaXplICogMC43KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYygwLCAwLCBwLnNpemUgKiAwLjUsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIH1cbiAgICAgIGN0eC5yZXN0b3JlKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEdsb3NzYXJ5VGVybSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IEdMT1NTQVJZX1RFUk1TOiBHbG9zc2FyeVRlcm1bXSA9IFtcbiAge1xuICAgIGlkOiAncHJpbWFyeScsXG4gICAgdGVybTogJ1ByaW1hcnkgU291cmNlJyxcbiAgICBzaG9ydERlZjogJ09yaWdpbmFsLCBmaXJzdGhhbmQgZGF0YSBvciBvZmZpY2lhbCByZWNvcmRzLicsXG4gICAgcGxhaW5FeHBsYW5hdGlvbjpcbiAgICAgICdBIHByaW1hcnkgc291cmNlIGlzIGRpcmVjdCBldmlkZW5jZSBjcmVhdGVkIGF0IHRoZSB0aW1lIG9mIGFuIGV2ZW50XHUyMDE0bGlrZSBhIGNpdHkgYnVkZ2V0LCBhIHNjaWVudGlmaWMgZGF0YXNldCwgYSBzY2hvb2wgYm9hcmQgcG9saWN5IGRyYWZ0LCBvciBhIGNvdXJ0IGZpbGluZy4gTm9ib2R5IGhhcyBmaWx0ZXJlZCBvciBzcHVuIGl0IHlldC4nLFxuICAgIHJlYWxMaWZlVGlwOlxuICAgICAgJ0xvb2sgZm9yIGxpbmtzIHRvIHJhdyByZXBvcnRzLCAuZ292Ly5lZHUgZGF0YXNldHMsIG9yIGZ1bGwgdHJhbnNjcmlwdHMgcmF0aGVyIHRoYW4gc29tZW9uZSBzdW1tYXJpemluZyB0aGVtLicsXG4gICAgY29sb3I6ICcjMWY0ZTc5JyxcbiAgfSxcbiAge1xuICAgIGlkOiAnd2lyZScsXG4gICAgdGVybTogJ1dpcmUgUmVwb3J0JyxcbiAgICBzaG9ydERlZjogJ1N0cmFpZ2h0LWZhY3QgcmVwb3J0aW5nIHdyaXR0ZW4gdG8gaW5mb3JtLCBub3QgcGVyc3VhZGUuJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ1dpcmUgam91cm5hbGlzbSBmb2N1c2VzIG9uIHRoZSBjb3JlIHdobywgd2hhdCwgd2hlbiwgYW5kIHdoZXJlIHVzaW5nIHZlcmlmaWVkIHF1b3RlcyBhbmQgbmV1dHJhbCB3b3JkaW5nLiBPdGhlciBuZXdzcm9vbXMgcmVseSBvbiB3aXJlIHJlcG9ydHMgYXMgYSBmYWN0dWFsIGJhY2tib25lLicsXG4gICAgcmVhbExpZmVUaXA6XG4gICAgICAnTm90aWNlIGNhbG0gaGVhZGxpbmVzLCBuYW1lZCBzb3VyY2VzLCBhbmQgbXVsdGlwbGUgZGF0ZXMgb3IgbnVtYmVycyB3aXRob3V0IGVtb3Rpb25hbCBhZGplY3RpdmVzLicsXG4gICAgY29sb3I6ICcjMmM2ZTYzJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZXhwZXJ0JyxcbiAgICB0ZXJtOiAnRG9tYWluIEV4cGVydCcsXG4gICAgc2hvcnREZWY6ICdBbmFseXNpcyBmcm9tIGEgdHJhaW5lZCBzcGVjaWFsaXN0IHdobyBzdHVkaWVzIHRoZSB0b3BpYy4nLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnQSBkb21haW4gZXhwZXJ0XHUyMDE0c3VjaCBhcyBhIHRyYW5zaXQgZW5naW5lZXIsIGVkdWNhdGlvbiByZXNlYXJjaGVyLCBvciBoeWRyb2xvZ2lzdFx1MjAxNGV4cGxhaW5zIHdoYXQgcmF3IGRhdGEgYWN0dWFsbHkgbWVhbnMgYW5kIHBvaW50cyBvdXQgdHJhZGUtb2ZmcyBvciBoaWRkZW4gcmlza3MuJyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdDaGVjayB3aGV0aGVyIHRoZSBwZXJzb25cdTIwMTlzIGJhY2tncm91bmQgbWF0Y2hlcyB0aGUgdG9waWMgYW5kIHdoZXRoZXIgdGhleSBjaXRlIHBlZXItcmV2aWV3ZWQgZXZpZGVuY2UuJyxcbiAgICBjb2xvcjogJyM1YjNmOGMnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdvcGVkJyxcbiAgICB0ZXJtOiAnT3AtRWQgKE9waW5pb24pJyxcbiAgICBzaG9ydERlZjogJ0EgbGFiZWxlZCBhcmd1bWVudCBzaG93aW5nIG9uZSBpbmZvcm1lZCB2aWV3cG9pbnQuJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ1Nob3J0IGZvciBcIm9wcG9zaXRlIHRoZSBlZGl0b3JpYWwgcGFnZSxcIiBhbiBvcC1lZCBpcyBhIGNsZWFybHkgbGFiZWxlZCBvcGluaW9uIGVzc2F5LiBSZWFkaW5nIHR3byB0aG91Z2h0ZnVsLCBvcHBvc2luZyBvcC1lZHMgaGVscHMgeW91IHNlZSB3aHkgcmVhc29uYWJsZSBwZW9wbGUgZGlzYWdyZWUgb24gc29sdXRpb25zLicsXG4gICAgcmVhbExpZmVUaXA6XG4gICAgICAnT3AtZWRzIGFyZSB2YWx1YWJsZSB3aGVuIHBhaXJlZCB3aXRoIG9wcG9zaW5nIHZpZXdzXHUyMDE0anVzdCBuZXZlciBjb25mdXNlIGFuIG9waW5pb24gY29sdW1uIHdpdGggcmF3IGZhY3QuJyxcbiAgICBjb2xvcjogJyNhMzU3MWEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjbGlja2JhaXQnLFxuICAgIHRlcm06ICdDbGlja2JhaXQgJiBSdW1vcicsXG4gICAgc2hvcnREZWY6ICdTZW5zYXRpb25hbCBoZWFkbGluZXMgYnVpbHQgdG8gc3Bhcmsgb3V0cmFnZSBvciBjbGlja3MuJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0NsaWNrYmFpdCB1c2VzIEFMTC1DQVBTIHBhbmljLCBhbm9ueW1vdXMgXCJpbnNpZGVyXCIgY2xhaW1zLCBvciBjaGVycnktcGlja2VkIG51bWJlcnMgdG8gZ3JhYiBhdHRlbnRpb24gaW5zdGVhZCBvZiBpbmZvcm1pbmcgeW91LiBJdCB3ZWFrZW5zIGEgYnJpZWZpbmcgaWYgbGVmdCBpbnNpZGUuJyxcbiAgICByZWFsTGlmZVRpcDpcbiAgICAgICdQYXVzZSB3aGVuIGEgaGVhZGxpbmUgbWFrZXMgeW91IGluc3RhbnRseSBhbmdyeSBvciBzaG9ja2VkXHUyMDE0Y2hlY2sgaWYgYW55IG5hbWVkIGRhdGEgb3IgcHJpbWFyeSBzb3VyY2UgYmFja3MgaXQgdXAuJyxcbiAgICBjb2xvcjogJyNiNDIzMmMnLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0cmlhbmd1bGF0aW9uJyxcbiAgICB0ZXJtOiAnVHJpYW5ndWxhdGlvbicsXG4gICAgc2hvcnREZWY6ICdDcm9zcy1jaGVja2luZyBtdWx0aXBsZSBpbmRlcGVuZGVudCBzb3VyY2UgdHlwZXMuJyxcbiAgICBwbGFpbkV4cGxhbmF0aW9uOlxuICAgICAgJ0p1c3QgbGlrZSBuYXZpZ2F0b3JzIHVzZSB0aHJlZSBwb2ludHMgdG8gZmluZCBhIHRydWUgbG9jYXRpb24sIGNyaXRpY2FsIHJlYWRlcnMgY29tYmluZSBwcmltYXJ5IGRhdGEsIHdpcmUgcmVwb3J0aW5nLCBleHBlcnQgY29udGV4dCwgYW5kIGRpdmVyc2Ugdmlld3BvaW50cyB0byBzZWUgdGhlIGZ1bGwgcGljdHVyZS4nLFxuICAgIHJlYWxMaWZlVGlwOlxuICAgICAgJ05ldmVyIHJlbHkgb24gYSBzaW5nbGUgcG9zdC4gQ29tYmluZSBhdCBsZWFzdCAzXHUyMDEzNSBjb21wbGVtZW50YXJ5IHNvdXJjZSB0eXBlcyBiZWZvcmUgZm9ybWluZyBhIGNvbmNsdXNpb24uJyxcbiAgICBjb2xvcjogJyMxYjM2NWQnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdjb25zZW5zdXMnLFxuICAgIHRlcm06ICdDb25zZW5zdXMnLFxuICAgIHNob3J0RGVmOiAnQ29yZSBmYWN0cyB0aGF0IHJlbGlhYmxlLCBpbmRlcGVuZGVudCBzb3VyY2VzIGFncmVlIG9uLicsXG4gICAgcGxhaW5FeHBsYW5hdGlvbjpcbiAgICAgICdDb25zZW5zdXMgaXMgdGhlIHNoYXJlZCBmb3VuZGF0aW9uIG9mIHZlcmlmaWVkIGZhY3RzXHUyMDE0c3VjaCBhcyBwcm9qZWN0IGNvc3QsIHRpbWVsaW5lLCBvciBtZWFzdXJlZCB0ZXN0IHJlc3VsdHNcdTIwMTR0aGF0IGhvbGQgc3RlYWR5IGFjcm9zcyBvZmZpY2lhbCByZWNvcmRzLCB3aXJlIG5ld3MsIGFuZCBleHBlcnRzLicsXG4gICAgcmVhbExpZmVUaXA6XG4gICAgICAnQXNrOiBcIldoYXQgY29uY3JldGUgbnVtYmVycyBvciBldmVudHMgZG8gYm90aCBzaWRlcyBhY2NlcHQgYXMgdHJ1ZT9cIicsXG4gICAgY29sb3I6ICcjOGE2NTAwJyxcbiAgfSxcbiAge1xuICAgIGlkOiAnZGl2ZXJnZW5jZScsXG4gICAgdGVybTogJ0RpdmVyZ2VuY2UnLFxuICAgIHNob3J0RGVmOiAnV2hlcmUgaW5mb3JtZWQgcGVvcGxlIGludGVycHJldCB0aGUgc2FtZSBmYWN0cyBkaWZmZXJlbnRseS4nLFxuICAgIHBsYWluRXhwbGFuYXRpb246XG4gICAgICAnRXZlbiB3aGVuIGV2ZXJ5b25lIGFncmVlcyBvbiB0aGUgZmFjdHMsIHBlb3BsZSBtYXkgcHJpb3JpdGl6ZSBkaWZmZXJlbnQgdmFsdWVzXHUyMDE0bGlrZSBzcGVlZCB2cy4gY29zdCwgb3IgcHJpdmFjeSB2cy4gY29udmVuaWVuY2UuIFNwb3R0aW5nIGRpdmVyZ2VuY2UgYnVpbGRzIEludGVsbGVjdHVhbCBCYWxhbmNlLicsXG4gICAgcmVhbExpZmVUaXA6XG4gICAgICAnTG9vayBmb3IgdGhlIHZhbHVlIHRyYWRlLW9mZiBiZWhpbmQgZWFjaCBvcGluaW9uIHJhdGhlciB0aGFuIGFzc3VtaW5nIG9uZSBzaWRlIGlzIGFjdGluZyBpbiBiYWQgZmFpdGguJyxcbiAgICBjb2xvcjogJyMwZTYyNzQnLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldEdsb3NzYXJ5QnlJZChpZDogc3RyaW5nKTogR2xvc3NhcnlUZXJtIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIEdMT1NTQVJZX1RFUk1TLmZpbmQoKGl0ZW0pID0+IGl0ZW0uaWQgPT09IGlkKTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IFdlZWtDb25maWcgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBXRUVLUzogV2Vla0NvbmZpZ1tdID0gW1xuICB7XG4gICAgd2Vla051bWJlcjogMSxcbiAgICB0aXRsZTogJ01ldHJvIFJhaWwgRXhwYW5zaW9uJyxcbiAgICB0b3BpY1RhZzogJ1dFRUsgMSBcdTAwQjcgTE9DQUwgVFJBTlNJVCcsXG4gICAgYnJpZWZpbmdQcm9tcHQ6XG4gICAgICAnQXNzZW1ibGUgNSB2ZXJpZmllZCBzb3VyY2VzIGZvciB0aGUgQ2l0eSBDb3VuY2lsXHUyMDE5cyBGcmlkYXkgdHJhbnNpdCBicmllZmluZy4gSW5jbHVkZSBQcmltYXJ5IERhdGEsIFdpcmUgTmV3cywgYSBEb21haW4gRXhwZXJ0LCBhbmQgQk9USCBPcHBvc2luZyBPcC1FZHNcdTIwMTR3aGlsZSBSZWQtRmxhZ2dpbmcgJiBEaXNjYXJkaW5nIGNsaWNrYmFpdC4nLFxuICAgIHRpbWVMaW1pdFNlY29uZHM6IDk1LFxuICAgIHVubG9ja2VkVG9vbHM6IFsnc3RhbXAnXSxcbiAgICBjb25zZW5zdXNTdW1tYXJ5OlxuICAgICAgJ0V2ZXJ5IHZlcmlmaWVkIHNvdXJjZSBhZ3JlZXMgdGhlIDYuMi1taWxlIEVhc3RzaWRlIHJhaWwgZXh0ZW5zaW9uIGNvc3RzICQ0MjBNLCB0YWtlcyA0IHllYXJzIHRvIGJ1aWxkLCBhbmQgd291bGQgY3V0IHBlYWsgY29tbXV0ZSB0aW1lcyBieSB+MTggbWludXRlcy4nLFxuICAgIGRpdmVyZ2VuY2VTdW1tYXJ5OlxuICAgICAgJ09wLUVkIEEgYXJndWVzIHJhaWwgbG9ja3MgaW4gbG9uZy10ZXJtIGNsZWFuIGNhcGFjaXR5IGZvciBncm93aW5nIG5laWdoYm9yaG9vZHMsIHdoaWxlIE9wLUVkIEIgYXJndWVzIHJhcGlkIGVsZWN0cmljIGJ1c2VzIGNvdWxkIHNlcnZlIHR3aWNlIGFzIG1hbnkgc3RyZWV0cyBzb29uZXIgZm9yIGxlc3MgbW9uZXkuJyxcbiAgICBkb2N1bWVudHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3MS1wcmltYXJ5JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdwcmltYXJ5JyxcbiAgICAgICAgY2F0ZWdvcnlMYWJlbDogJ1ByaW1hcnkgU291cmNlJyxcbiAgICAgICAgaGVhZGxpbmU6ICdNZXRybyBUcmFuc2l0IEF1dGhvcml0eSBGWTI2IENhcGl0YWwgQnVkZ2V0ICYgUmlkZXJzaGlwIEZvcmVjYXN0JyxcbiAgICAgICAgb3V0bGV0OiAnQ2l0eSBDbGVyayBQdWJsaWMgQXJjaGl2ZSAoLmdvdiknLFxuICAgICAgICBkYXRlOiAnTW9uIFx1MDBCNyAwODoxNScsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ09mZmljaWFsIGVuZ2luZWVyaW5nIGZpbGluZzogNi4yLW1pbGUgRWFzdHNpZGUgcmFpbCBjb3JyaWRvciBlc3RpbWF0ZWQgYXQgJDQyME0gKDU1JSBmZWRlcmFsIGdyYW50KSwgcHJvamVjdGVkIDI4LDAwMCBkYWlseSByaWRlcnMsIDQ4LW1vbnRoIGJ1aWxkIHNjaGVkdWxlLicsXG4gICAgICAgIGNyZWRpYmlsaXR5Q2x1ZTogJ1ZlcmlmaWVkIFB1YmxpYyBGaWxpbmcgXHUwMEI3IEF1ZGl0ZWQgZW5naW5lZXJpbmcgdGFibGVzICYgcmF3IGNvc3QgYnJlYWtkb3duLicsXG4gICAgICAgIGNyZWRpYmlsaXR5TGV2ZWw6ICdoaWdoJyxcbiAgICAgICAgY29uc2Vuc3VzTm90ZTogJ0NvbmZpcm1zICQ0MjBNIGNvc3QsIDQteWVhciB0aW1lbGluZSwgYW5kIDE4LW1pbiBjb21tdXRlIHNhdmluZ3MuJyxcbiAgICAgICAgcmV2aWV3Tm90ZTogJ0Vzc2VudGlhbCBiYWNrYm9uZTogcmF3IG9mZmljaWFsIGZpZ3VyZXMgZXZlcnlvbmUgY2FuIGNoZWNrLicsXG4gICAgICAgIGlzQ2xpY2tiYWl0OiBmYWxzZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndzEtY2xpY2stMScsXG4gICAgICAgIGNhdGVnb3J5OiAnY2xpY2tiYWl0JyxcbiAgICAgICAgY2F0ZWdvcnlMYWJlbDogJ1ZpcmFsIFBvc3QnLFxuICAgICAgICBoZWFkbGluZTogJ1NIT0NLSU5HIExFQUs6IENpdHkgU2VjcmV0bHkgUGxhbnMgdG8gQkFOIEFsbCBDYXJzIERvd250b3duPyEnLFxuICAgICAgICBvdXRsZXQ6ICdCdXp6Rmxhc2ggRGFpbHknLFxuICAgICAgICBkYXRlOiAnVHVlIFx1MDBCNyAyMjoxMCcsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ0FuIHVubmFtZWQgXCJpbnNpZGVyXCIgc2F5cyB0aGUgcmFpbCBwbGFuIGlzIGEgc25lYWt5IHBsb3QgdG8gb3V0bGF3IGZhbWlseSBjYXJzIGJ5IG5leHQgc3VtbWVyISBTaGFyZSB0aGlzIGJlZm9yZSB0aGV5IGRlbGV0ZSBpdCEnLFxuICAgICAgICBjcmVkaWJpbGl0eUNsdWU6ICdSZWQgRmxhZyBcdTAwQjcgQW5vbnltb3VzIHJ1bW9yLCBBTEwtQ0FQUyBwYW5pYywgemVybyBvZmZpY2lhbCBjaXRhdGlvbi4nLFxuICAgICAgICBjcmVkaWJpbGl0eUxldmVsOiAnbG93JyxcbiAgICAgICAgcmV2aWV3Tm90ZTogJ0NsYXNzaWMgb3V0cmFnZSBjbGlja2JhaXQgd2l0aCB6ZXJvIGV2aWRlbmNlXHUyMDE0bXVzdCBiZSBSZWQtRmxhZ2dlZCBhbmQgZGlzY2FyZGVkLicsXG4gICAgICAgIGlzQ2xpY2tiYWl0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3MS1vcGVkLWEnLFxuICAgICAgICBjYXRlZ29yeTogJ29wZWRfYScsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdPcC1FZCBcdTAwQjcgVmlldyBBJyxcbiAgICAgICAgaGVhZGxpbmU6ICdPcGluaW9uOiBCdWlsZCB0aGUgUmFpbCBOb3cgQmVmb3JlIFRyYWZmaWMgR3JpZGxvY2tzIEVhc3RzaWRlJyxcbiAgICAgICAgb3V0bGV0OiAnRGFpbHkgSGVyYWxkIE9waW5pb24nLFxuICAgICAgICBkYXRlOiAnV2VkIFx1MDBCNyAxNjowNScsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ1dpdGggZmVkZXJhbCBtYXRjaGluZyBmdW5kcyBleHBpcmluZyBuZXh0IHllYXIsIGRlbGF5aW5nIHJhaWwgd2lsbCBjb3N0IHRheHBheWVycyBtb3JlIGxhdGVyLiBSZWxpYWJsZSB0cmFpbnMgY29ubmVjdCBzdHVkZW50cyBhbmQgbnVyc2VzIGRpcmVjdGx5IHRvIGRvd250b3duIGpvYnMuJyxcbiAgICAgICAgY3JlZGliaWxpdHlDbHVlOiAnTGFiZWxlZCBPcGluaW9uIFx1MDBCNyBUcmFuc3BhcmVudCBhdXRob3IsIGFyZ3VlcyBmcm9tIHNoYXJlZCBidWRnZXQgZmFjdHMuJyxcbiAgICAgICAgY3JlZGliaWxpdHlMZXZlbDogJ29waW5pb24nLFxuICAgICAgICBkaXZlcmdlbmNlTm90ZTogJ1ByaW9yaXRpemVzIGxvbmctdGVybSBoaWdoLWNhcGFjaXR5IHJhaWwgYW5kIGZlZGVyYWwgZ3JhbnQgdGltaW5nLicsXG4gICAgICAgIHJldmlld05vdGU6ICdUaG91Z2h0ZnVsIHByby1yYWlsIHBlcnNwZWN0aXZlXHUyMDE0cGFpciB3aXRoIFZpZXcgQiBmb3IgYmFsYW5jZS4nLFxuICAgICAgICBpc0NsaWNrYmFpdDogZmFsc2UsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3cxLW9wZWQtYicsXG4gICAgICAgIGNhdGVnb3J5OiAnb3BlZF9iJyxcbiAgICAgICAgY2F0ZWdvcnlMYWJlbDogJ09wLUVkIFx1MDBCNyBWaWV3IEInLFxuICAgICAgICBoZWFkbGluZTogJ09waW5pb246IEVsZWN0cmljIEV4cHJlc3MgQnVzZXMgQ291bGQgSGVscCBNb3JlIFJpZGVycyBTb29uZXInLFxuICAgICAgICBvdXRsZXQ6ICdNZXRybyBDaXZpYyBSZXZpZXcnLFxuICAgICAgICBkYXRlOiAnVGh1IFx1MDBCNyAwNzo1MCcsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ0ZvdXIgeWVhcnMgb2YgdG9ybi11cCBzdHJlZXRzIHdpbGwgaHVydCBzbWFsbCBiYWtlcmllcyBhbmQgY2xpbmljcy4gRGVkaWNhdGVkIGVsZWN0cmljIGJ1cyBsYW5lcyBjb3N0IGEgZnJhY3Rpb24gb2YgcmFpbCBhbmQgY2FuIGxhdW5jaCBhY3Jvc3MgdGhyZWUgbmVpZ2hib3Job29kcyBpbiAxNCBtb250aHMuJyxcbiAgICAgICAgY3JlZGliaWxpdHlDbHVlOiAnTGFiZWxlZCBPcGluaW9uIFx1MDBCNyBUcmFuc3BhcmVudCBhdXRob3IsIHdlaWdocyB0cmFkZS1vZmZzIHJlc3BlY3RmdWxseS4nLFxuICAgICAgICBjcmVkaWJpbGl0eUxldmVsOiAnb3BpbmlvbicsXG4gICAgICAgIGRpdmVyZ2VuY2VOb3RlOiAnUHJpb3JpdGl6ZXMgZmFzdGVyIHJvbGxvdXQsIGxvd2VyIGRpc3J1cHRpb24sIGFuZCBmbGV4aWJsZSBidXMgcm91dGVzLicsXG4gICAgICAgIHJldmlld05vdGU6ICdXZWxsLXJlYXNvbmVkIGNvdW50ZXItYXJndW1lbnRcdTIwMTRiYWxhbmNlcyBWaWV3IEEgY2xlYW5seS4nLFxuICAgICAgICBpc0NsaWNrYmFpdDogZmFsc2UsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3cxLXdpcmUnLFxuICAgICAgICBjYXRlZ29yeTogJ3dpcmUnLFxuICAgICAgICBjYXRlZ29yeUxhYmVsOiAnV2lyZSBSZXBvcnQnLFxuICAgICAgICBoZWFkbGluZTogJ0NvdW5jaWwgU2V0cyBGcmlkYXkgVm90ZSBvbiBFYXN0c2lkZSBSYWlsIEFmdGVyIFB1YmxpYyBIZWFyaW5ncycsXG4gICAgICAgIG91dGxldDogJ0NpdmljIFdpcmUgU2VydmljZScsXG4gICAgICAgIGRhdGU6ICdUdWUgXHUwMEI3IDExOjQwJyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnTW9yZSB0aGFuIDE0MCByZXNpZGVudHMgc3Bva2UgYWNyb3NzIHRocmVlIGhlYXJpbmdzIHRoaXMgd2Vlay4gU3VwcG9ydGVycyBjaXRlZCBmYXN0ZXIgaG9zcGl0YWwgYWNjZXNzOyBzaG9wIG93bmVycyByYWlzZWQgY29uY2VybnMgYWJvdXQgY29uc3RydWN0aW9uIGRldG91cnMuJyxcbiAgICAgICAgY3JlZGliaWxpdHlDbHVlOiAnU3RyYWlnaHQtRmFjdCBXaXJlIFx1MDBCNyBOYW1lZCBvZmZpY2lhbHMsIG5ldXRyYWwgdG9uZSwgdHdvLXNvdXJjZSB2ZXJpZmljYXRpb24uJyxcbiAgICAgICAgY3JlZGliaWxpdHlMZXZlbDogJ2hpZ2gnLFxuICAgICAgICBjb25zZW5zdXNOb3RlOiAnQ29ycm9ib3JhdGVzIHZvdGUgZGF0ZSBhbmQgc3VtbWFyaXplcyB2ZXJpZmllZCBwdWJsaWMgdGVzdGltb255LicsXG4gICAgICAgIHJldmlld05vdGU6ICdTdHJvbmcgZmFjdHVhbCByZXBvcnRpbmcgd2l0aCB6ZXJvIHBhcnRpc2FuIHNwaW4uJyxcbiAgICAgICAgaXNDbGlja2JhaXQ6IGZhbHNlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3MS1jbGljay0yJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjbGlja2JhaXQnLFxuICAgICAgICBjYXRlZ29yeUxhYmVsOiAnUnVtb3IgVGhyZWFkJyxcbiAgICAgICAgaGVhZGxpbmU6ICdUcmFpbnMgQXJlIDEwMCUgRW1wdHkgRXZlcnl3aGVyZVx1MjAxNFRoaXMgVmlyYWwgUGhvdG8gUHJvdmVzIEl0IScsXG4gICAgICAgIG91dGxldDogJ0hvdFRha2UgSHViJyxcbiAgICAgICAgZGF0ZTogJ1dlZCBcdTAwQjcgMTk6NDUnLFxuICAgICAgICBleGNlcnB0OlxuICAgICAgICAgICdPbmUgYmx1cnJ5IHNuYXBzaG90IG9mIGFuIGVtcHR5IHRyYWluIGNhciAodGFrZW4gYXQgMTE6NTAgUE0gZHVyaW5nIGEgc3Rvcm0pIHByb3ZlcyBub2JvZHkgd2FudHMgdHJhbnNpdC4gV2h5IHdvblx1MjAxOXQgdGhlIG1lZGlhIHNob3cgeW91IHRoaXM/IScsXG4gICAgICAgIGNyZWRpYmlsaXR5Q2x1ZTogJ1JlZCBGbGFnIFx1MDBCNyBDaGVycnktcGlja2VkIHNpbmdsZSBwaG90byBpZ25vcmluZyBmdWxsIHJpZGVyc2hpcCBkYXRhLicsXG4gICAgICAgIGNyZWRpYmlsaXR5TGV2ZWw6ICdsb3cnLFxuICAgICAgICByZXZpZXdOb3RlOiAnTWlzbGVhZGluZyBhbmVjZG90ZSBkaXNndWlzZWQgYXMgcHJvb2ZcdTIwMTRmaWx0ZXIgaXQgb3V0IScsXG4gICAgICAgIGlzQ2xpY2tiYWl0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3MS1leHBlcnQnLFxuICAgICAgICBjYXRlZ29yeTogJ2V4cGVydCcsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdEb21haW4gRXhwZXJ0JyxcbiAgICAgICAgaGVhZGxpbmU6ICdDaXZpbCBFbmdpbmVlcjogSG93IFJhaWwgJiBCdXMgUmFwaWQgVHJhbnNpdCBDb21wYXJlIE92ZXIgMjAgWWVhcnMnLFxuICAgICAgICBvdXRsZXQ6ICdVcmJhbiBNb2JpbGl0eSBJbnN0aXR1dGUnLFxuICAgICAgICBkYXRlOiAnV2VkIFx1MDBCNyAwOToyMCcsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ0RyLiBQcml5YSBOYWlyICgyMCB5cnMgdHJhbnNpdCBwbGFubmluZyk6IFJhaWwgY2FycmllcyBoaWdoZXIgcGVhayBsb2FkcyBhbmQgbGFzdHMgNTArIHllYXJzLCBidXQgb25seSBoaXRzIHJpZGVyc2hpcCBnb2FscyBpZiBzdGF0aW9ucyBpbmNsdWRlIHNhZmUgYmlrZSBhbmQgYnVzIGZlZWRlcnMuJyxcbiAgICAgICAgY3JlZGliaWxpdHlDbHVlOiAnQ3JlZGVudGlhbGVkIFNwZWNpYWxpc3QgXHUwMEI3IFBlZXItcmV2aWV3ZWQgdHJhbnNpdCBsaWZlY3ljbGUgYW5hbHlzaXMuJyxcbiAgICAgICAgY3JlZGliaWxpdHlMZXZlbDogJ2hpZ2gnLFxuICAgICAgICBjb25zZW5zdXNOb3RlOiAnQWNjZXB0cyB0aGUgJDQyME0gZXN0aW1hdGU7IGFkZHMgMjAteWVhciBtYWludGVuYW5jZSBjb250ZXh0LicsXG4gICAgICAgIHJldmlld05vdGU6ICdBZGRzIGV4cGVydCBudWFuY2UgYmV5b25kIHNpbXBsZSB5ZXMvbm8gaGVhZGxpbmVzLicsXG4gICAgICAgIGlzQ2xpY2tiYWl0OiBmYWxzZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndzEtY2xpY2stMycsXG4gICAgICAgIGNhdGVnb3J5OiAnY2xpY2tiYWl0JyxcbiAgICAgICAgY2F0ZWdvcnlMYWJlbDogJ1Nwb25zb3JlZCBBZCcsXG4gICAgICAgIGhlYWRsaW5lOiAnNSBSZWFzb25zIENvbW11dGVycyBBcmUgRnVyaW91cyAoTnVtYmVyIDMgV2lsbCBCbG93IFlvdXIgTWluZCEpJyxcbiAgICAgICAgb3V0bGV0OiAnQ2xpY2tXYXZlIE1lZGlhJyxcbiAgICAgICAgZGF0ZTogJ1RodSBcdTAwQjcgMTA6MTInLFxuICAgICAgICBleGNlcnB0OlxuICAgICAgICAgICdTcG9uc29yZWQgYnkgUXVpY2tQYXJrIEdhcmFnZXM6IERpc2NvdmVyIHdoeSBldmVyeW9uZSBzdXBwb3NlZGx5IGhhdGVzIHdhaXRpbmcgZm9yIHRyYWlucywgcGx1cyBhIGNvdXBvbiBmb3IgbW9udGhseSBwYXJraW5nIScsXG4gICAgICAgIGNyZWRpYmlsaXR5Q2x1ZTogJ1JlZCBGbGFnIFx1MDBCNyBQYWlkIGFkdmVydGlzZW1lbnQgZGlzZ3Vpc2VkIGFzIG5ld3MgY292ZXJhZ2UuJyxcbiAgICAgICAgY3JlZGliaWxpdHlMZXZlbDogJ2xvdycsXG4gICAgICAgIHJldmlld05vdGU6ICdVbmRpc2Nsb3NlZCBjb21tZXJjaWFsIGJpYXNcdTIwMTRuZXZlciBpbmNsdWRlIHNwb25zb3JlZCBhZHMgaW4gYSBicmllZmluZy4nLFxuICAgICAgICBpc0NsaWNrYmFpdDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIHdlZWtOdW1iZXI6IDIsXG4gICAgdGl0bGU6ICdDbGFzc3Jvb20gQUkgJiBEZXZpY2VzJyxcbiAgICB0b3BpY1RhZzogJ1dFRUsgMiBcdTAwQjcgU0NIT09MIFRFQ0ggUE9MSUNZJyxcbiAgICBicmllZmluZ1Byb21wdDpcbiAgICAgICdQYXJlbnRzIGFuZCB0ZWFjaGVycyBuZWVkIGEgY2xlYXIgYnJpZWZpbmcgb24gdGhlIGRpc3RyaWN0XHUyMDE5cyBwcm9wb3NlZCBDbGFzc3Jvb20gQUkgJiBQaG9uZSBQb2xpY3kuIFVzZSB5b3VyIG5ldyBDUkVESUJJTElUWSBMRU5TIHRvb2wgdG8gaW5zcGVjdCBoaWRkZW4gc291cmNlIGNsdWVzIScsXG4gICAgdGltZUxpbWl0U2Vjb25kczogOTUsXG4gICAgdW5sb2NrZWRUb29sczogWydzdGFtcCcsICdsZW5zJ10sXG4gICAgaW50cm9FeHBsYW5hdGlvbjoge1xuICAgICAgaWQ6ICd0b29sX2xlbnNfaW50cm8nLFxuICAgICAgdGl0bGU6ICdOZXcgVG9vbCBVbmxvY2tlZDogQ3JlZGliaWxpdHkgTGVucycsXG4gICAgICBiYWRnZTogJ1dFRUsgMiBVUEdSQURFJyxcbiAgICAgIGJvZHk6ICdSZWFsIGVkaXRvcnMgbmV2ZXIganVkZ2UgYSBzdG9yeSBieSBpdHMgaGVhZGxpbmUgYWxvbmVcdTIwMTR0aGV5IGNoZWNrIHdobyBmdW5kZWQgaXQsIHdobyBpcyBxdW90ZWQsIGFuZCB3aGV0aGVyIHByaW1hcnkgZXZpZGVuY2UgaXMgY2l0ZWQuIENsaWNrIHRoZSBDcmVkaWJpbGl0eSBMZW5zIGJ1dHRvbiBvbiB5b3VyIGRlc2sgdG8gcmV2ZWFsIFNvdXJjZSBWZXJpZmljYXRpb24gQ2x1ZXMgb24gZXZlcnkgZG9jdW1lbnQhJyxcbiAgICAgIHRpcDogJ1VzZSB0aGUgTGVucyB0byBzcG90IHNuZWFreSBzcG9uc29yZWQgcG9zdHMgb3IgZGlzZ3Vpc2VkIHJ1bW9ycyB0aGF0IGxvb2sgcG9saXRlIGF0IGZpcnN0IGdsYW5jZS4nLFxuICAgICAgdG9vbEljb246ICdhc3NldHMvc3ByaXRlcy90b29sX2xlbnMucG5nJyxcbiAgICB9LFxuICAgIGNvbnNlbnN1c1N1bW1hcnk6XG4gICAgICAnVmVyaWZpZWQgc291cmNlcyBhZ3JlZSB0aGF0IGEgMjAtc2Nob29sIHBpbG90IHJlZHVjZWQgY2xhc3Nyb29tIHBob25lIGRpc3RyYWN0aW9ucyBieSA0MSUsIHdoaWxlIHN0cnVjdHVyZWQgQUkgdHV0b3JpbmcgaGVscGVkIHN0cnVnZ2xpbmcgbWF0aCBzdHVkZW50cyBjYXRjaCB1cCB3aGVuIHRlYWNoZXJzIGd1aWRlZCBpdC4nLFxuICAgIGRpdmVyZ2VuY2VTdW1tYXJ5OlxuICAgICAgJ09wLUVkIEEgZmF2b3JzIHN0cmljdCBwaG9uZS1mcmVlIHBvdWNoZXMgYW5kIHRlYWNoZXItcGFjZWQgQUkgdG8gcHJvdGVjdCBmb2N1cyBhbmQgd3JpdGluZyBza2lsbHMsIHdoaWxlIE9wLUVkIEIgZmF2b3JzIHRlYWNoaW5nIHN0dWRlbnRzIHJlc3BvbnNpYmxlIHNlbGYtbWFuYWdlbWVudCBhbmQgQUkgbGl0ZXJhY3kgZWFybHkuJyxcbiAgICBkb2N1bWVudHM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3Mi1wcmltYXJ5JyxcbiAgICAgICAgY2F0ZWdvcnk6ICdwcmltYXJ5JyxcbiAgICAgICAgY2F0ZWdvcnlMYWJlbDogJ1ByaW1hcnkgU291cmNlJyxcbiAgICAgICAgaGVhZGxpbmU6ICdPYWtyaWRnZSBTY2hvb2wgRGlzdHJpY3QgUGlsb3QgUmVwb3J0OiBEZXZpY2UgUG9saWN5ICYgTWF0aCBPdXRjb21lcycsXG4gICAgICAgIG91dGxldDogJ09ha3JpZGdlIEJvYXJkIG9mIEVkdWNhdGlvbicsXG4gICAgICAgIGRhdGU6ICdNb24gXHUwMEI3IDA5OjAwJyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnRGF0YSBmcm9tIDIwIG1pZGRsZSAmIGhpZ2ggc2Nob29scyAobj00LDgwMCk6IHBob25lLWZyZWUgY2xhc3Nyb29tcyBzYXcgNDElIGZld2VyIG9mZi10YXNrIHJlZmVycmFsczsgdGVhY2hlci1zdXBlcnZpc2VkIEFJIHByYWN0aWNlIGxpZnRlZCBxdWl6IG1hc3RlcnkgYnkgOSUuJyxcbiAgICAgICAgY3JlZGliaWxpdHlDbHVlOiAnVmVyaWZpZWQgUHVibGljIERhdGFzZXQgXHUwMEI3IExhcmdlIHNhbXBsZSBzaXplICg0LDgwMCBzdHVkZW50cykgJiBvcGVuIG1ldGhvZG9sb2d5LicsXG4gICAgICAgIGNyZWRpYmlsaXR5TGV2ZWw6ICdoaWdoJyxcbiAgICAgICAgY29uc2Vuc3VzTm90ZTogJ0VzdGFibGlzaGVzIHRoZSA0MSUgZGlzdHJhY3Rpb24gZHJvcCBhbmQgOSUgc3VwZXJ2aXNlZCBBSSBnYWluLicsXG4gICAgICAgIHJldmlld05vdGU6ICdQcmltYXJ5IGRpc3RyaWN0IGRhdGEgYW5jaG9ycyB0aGUgZW50aXJlIHBvbGljeSBkaXNjdXNzaW9uLicsXG4gICAgICAgIGlzQ2xpY2tiYWl0OiBmYWxzZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndzItd2lyZScsXG4gICAgICAgIGNhdGVnb3J5OiAnd2lyZScsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdXaXJlIFJlcG9ydCcsXG4gICAgICAgIGhlYWRsaW5lOiAnRGlzdHJpY3QgRHJhZnRzIEZhbGwgUG9saWN5IFBhaXJpbmcgUGhvbmUgTG9ja2JveGVzIFdpdGggQUkgR3VpZGVsaW5lcycsXG4gICAgICAgIG91dGxldDogJ0VkdWNhdGlvbiBXaXJlIERlc2snLFxuICAgICAgICBkYXRlOiAnVHVlIFx1MDBCNyAxMzoxNScsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ1VuZGVyIHRoZSBkcmFmdCBydWxlLCBwaG9uZXMgc3RheSBzaWxlbmNlZCBpbiBjbGFzc3Jvb20gY2FkZGllcyBkdXJpbmcgbGVzc29ucywgd2hpbGUgdGVhY2hlcnMgbWF5IGFwcHJvdmUgQUkgdG9vbHMgZm9yIGJyYWluc3Rvcm1pbmcgYW5kIHN0ZXAtYnktc3RlcCBtYXRoIGhpbnRzLicsXG4gICAgICAgIGNyZWRpYmlsaXR5Q2x1ZTogJ1ZlcmlmaWVkIFdpcmUgXHUwMEI3IFF1b3RlcyBzdXBlcmludGVuZGVudCwgdW5pb24gcmVwLCBhbmQgc3R1ZGVudCBjb3VuY2lsLicsXG4gICAgICAgIGNyZWRpYmlsaXR5TGV2ZWw6ICdoaWdoJyxcbiAgICAgICAgY29uc2Vuc3VzTm90ZTogJ0FjY3VyYXRlbHkgb3V0bGluZXMgd2hhdCB0aGUgZHJhZnQgcnVsZSBkb2VzIGFuZCBkb2VzIG5vdCBiYW4uJyxcbiAgICAgICAgcmV2aWV3Tm90ZTogJ0NsZWFyLCBuZXV0cmFsIHN1bW1hcnkgb2YgdGhlIGV4YWN0IHBvbGljeSBvbiB0aGUgdGFibGUuJyxcbiAgICAgICAgaXNDbGlja2JhaXQ6IGZhbHNlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3Mi1leHBlcnQnLFxuICAgICAgICBjYXRlZ29yeTogJ2V4cGVydCcsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdEb21haW4gRXhwZXJ0JyxcbiAgICAgICAgaGVhZGxpbmU6ICdDb2duaXRpdmUgU2NpZW50aXN0OiBXaHkgRnJpY3Rpb24gTWF0dGVycyBXaGVuIExlYXJuaW5nIFdpdGggQUknLFxuICAgICAgICBvdXRsZXQ6ICdKb3VybmFsIG9mIExlYXJuaW5nIFNjaWVuY2VzJyxcbiAgICAgICAgZGF0ZTogJ1dlZCBcdTAwQjcgMTA6MzAnLFxuICAgICAgICBleGNlcnB0OlxuICAgICAgICAgICdEci4gTWFyY3VzIEJlbGw6IEFJIGhlbHBzIHdoZW4gaXQgYXNrcyBndWlkaW5nIHF1ZXN0aW9ucyBsaWtlIGEgdHV0b3IsIGJ1dCBodXJ0cyBtZW1vcnkgd2hlbiBzdHVkZW50cyBjb3B5IGZ1bGwgYW5zd2Vycy4gQ2xlYXIgcnVicmljcyBtYXR0ZXIgbW9yZSB0aGFuIGJhbnMgYWxvbmUuJyxcbiAgICAgICAgY3JlZGliaWxpdHlDbHVlOiAnUGVlci1SZXZpZXdlZCBSZXNlYXJjaGVyIFx1MDBCNyBDaXRlcyA2IGxvbmdpdHVkaW5hbCBjbGFzc3Jvb20gc3R1ZGllcy4nLFxuICAgICAgICBjcmVkaWJpbGl0eUxldmVsOiAnaGlnaCcsXG4gICAgICAgIGNvbnNlbnN1c05vdGU6ICdFeHBsYWlucyB3aHkgdGVhY2hlci1ndWlkZWQgQUkgd29ya2VkIGluIHRoZSBkaXN0cmljdCBwaWxvdC4nLFxuICAgICAgICByZXZpZXdOb3RlOiAnQ3J1Y2lhbCBzY2llbnRpZmljIGNvbnRleHQgZXhwbGFpbmluZyBob3cgbGVhcm5pbmcgYWN0dWFsbHkgd29ya3MuJyxcbiAgICAgICAgaXNDbGlja2JhaXQ6IGZhbHNlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3Mi1vcGVkLWEnLFxuICAgICAgICBjYXRlZ29yeTogJ29wZWRfYScsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdPcC1FZCBcdTAwQjcgVmlldyBBJyxcbiAgICAgICAgaGVhZGxpbmU6ICdPcGluaW9uOiBHaXZlIFRlZW5zIFNpeCBIb3VycyBvZiBSZWFsIEZvY3VzIFdpdGhvdXQgQ29uc3RhbnQgUGluZ3MnLFxuICAgICAgICBvdXRsZXQ6ICdQYXJlbnQgJiBUZWFjaGVyIEZvcnVtJyxcbiAgICAgICAgZGF0ZTogJ1dlZCBcdTAwQjcgMTc6MjAnLFxuICAgICAgICBleGNlcnB0OlxuICAgICAgICAgICdFdmVuIGFkdWx0cyBzdHJ1Z2dsZSB0byBpZ25vcmUgbm90aWZpY2F0aW9ucy4gU3RvcmluZyBwaG9uZXMgZHVyaW5nIGNsYXNzIGxldHMga2lkcyB0YWxrIGZhY2UtdG8tZmFjZSBhdCBsdW5jaCBhbmQgd3JpdGUgdGhlaXIgb3duIGVzc2F5cyBiZWZvcmUgbGVhbmluZyBvbiBBSS4nLFxuICAgICAgICBjcmVkaWJpbGl0eUNsdWU6ICdMYWJlbGVkIE9waW5pb24gXHUwMEI3IFdyaXR0ZW4gYnkgYSAxMHRoLWdyYWRlIEVuZ2xpc2ggdGVhY2hlcjsgdHJhbnNwYXJlbnQgdmlldy4nLFxuICAgICAgICBjcmVkaWJpbGl0eUxldmVsOiAnb3BpbmlvbicsXG4gICAgICAgIGRpdmVyZ2VuY2VOb3RlOiAnVmFsdWVzIGRlZXAgYXR0ZW50aW9uLCBmYWNlLXRvLWZhY2Ugc29jaWFsIHRpbWUsIGFuZCBjb3JlIHdyaXRpbmcuJyxcbiAgICAgICAgcmV2aWV3Tm90ZTogJ1N0cm9uZyB0ZWFjaGVyL3BhcmVudCBhcmd1bWVudCBmb3IgZmlybSBjbGFzc3Jvb20gYm91bmRhcmllcy4nLFxuICAgICAgICBpc0NsaWNrYmFpdDogZmFsc2UsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3cyLW9wZWQtYicsXG4gICAgICAgIGNhdGVnb3J5OiAnb3BlZF9iJyxcbiAgICAgICAgY2F0ZWdvcnlMYWJlbDogJ09wLUVkIFx1MDBCNyBWaWV3IEInLFxuICAgICAgICBoZWFkbGluZTogJ09waW5pb246IFRlYWNoIERpZ2l0YWwgSnVkZ21lbnQgSW5zdGVhZCBvZiBMb2NraW5nIFRlY2ggQXdheScsXG4gICAgICAgIG91dGxldDogJ1lvdXRoIENpdmljIEdhemV0dGUnLFxuICAgICAgICBkYXRlOiAnVGh1IFx1MDBCNyAwODo0MCcsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ1N0dWRlbnRzIHdpbGwgdXNlIEFJIGFuZCBwaG9uZXMgaW4gY29sbGVnZSBhbmQgam9icy4gQ29hY2hlZCBzZWxmLXJlZ3VsYXRpb25cdTIwMTRwbHVzIGVtZXJnZW5jeSBmYW1pbHkgY2hlY2staW5zXHUyMDE0cHJlcGFyZXMgdXMgYmV0dGVyIHRoYW4gYmxhbmtldCBsb2NrYm94ZXMuJyxcbiAgICAgICAgY3JlZGliaWxpdHlDbHVlOiAnTGFiZWxlZCBPcGluaW9uIFx1MDBCNyBDby1hdXRob3JlZCBieSBoaWdoIHNjaG9vbCBzdHVkZW50IGNvdW5jaWwgJiBTVEVNIGNvYWNoLicsXG4gICAgICAgIGNyZWRpYmlsaXR5TGV2ZWw6ICdvcGluaW9uJyxcbiAgICAgICAgZGl2ZXJnZW5jZU5vdGU6ICdWYWx1ZXMgcmVhbC13b3JsZCBkaWdpdGFsIGxpdGVyYWN5LCB0cnVzdCwgYW5kIGZhbWlseSBjb21tdW5pY2F0aW9uLicsXG4gICAgICAgIHJldmlld05vdGU6ICdUaG91Z2h0ZnVsIHN0dWRlbnQtY2VudGVyZWQgY291bnRlci12aWV3XHUyMDE0cGFpcnMgY2xlYW5seSB3aXRoIFZpZXcgQS4nLFxuICAgICAgICBpc0NsaWNrYmFpdDogZmFsc2UsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3cyLWNsaWNrLTEnLFxuICAgICAgICBjYXRlZ29yeTogJ2NsaWNrYmFpdCcsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdWaXJhbCBQb3N0JyxcbiAgICAgICAgaGVhZGxpbmU6ICdBSSBIb21ld29yayBCb3RzIEFyZSBMaXRlcmFsbHkgRXJhc2luZyBLaWRzXHUyMDE5IEJyYWlucyBPdmVybmlnaHQhJyxcbiAgICAgICAgb3V0bGV0OiAnUGFuaWNTY3JvbGwgTmV0d29yaycsXG4gICAgICAgIGRhdGU6ICdUdWUgXHUwMEI3IDIwOjA1JyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnQSB2aXJhbCB2aWRlbyBjbGFpbXMgb25lIHdlZWsgb2YgQUkgdXNlIHNocmlua3MgdGVlbiBJUSBieSAzMCBwb2ludHMhIE5vIHN0dWR5IGlzIGxpbmtlZCwganVzdCBkcmFtYXRpYyBtdXNpYyBhbmQgc2NhcnkgcmVkIGFycm93cy4nLFxuICAgICAgICBjcmVkaWJpbGl0eUNsdWU6ICdSZWQgRmxhZyBcdTAwQjcgRmFicmljYXRlZCBzdGF0aXN0aWMsIHplcm8gc3R1ZHkgbGluaywgZmVhci1tb25nZXJpbmcuJyxcbiAgICAgICAgY3JlZGliaWxpdHlMZXZlbDogJ2xvdycsXG4gICAgICAgIHJldmlld05vdGU6ICdVbnZlcmlmaWVkIGZlYXItYmFpdCB3aXRoIGZha2UgbnVtYmVyc1x1MjAxNGZsYWcgYW5kIGRpc2NhcmQhJyxcbiAgICAgICAgaXNDbGlja2JhaXQ6IHRydWUsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3cyLWNsaWNrLTInLFxuICAgICAgICBjYXRlZ29yeTogJ2NsaWNrYmFpdCcsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdTcG9uc29yZWQgUGllY2UnLFxuICAgICAgICBoZWFkbGluZTogJ1doeSBFdmVyeSBTY2hvb2wgTVVTVCBCdXkgVHVyYm9UdXRvciBBSSBTdWJzY3JpcHRpb25zIFRvZGF5JyxcbiAgICAgICAgb3V0bGV0OiAnRWRUZWNoIEluc2lkZXIgUHJvbW8nLFxuICAgICAgICBkYXRlOiAnV2VkIFx1MDBCNyAxNDoxMCcsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ0luZGVwZW5kZW50LWxvb2tpbmcgYXJ0aWNsZSBjbGFpbWluZyB0cmFkaXRpb25hbCB0ZWFjaGVycyBhcmUgb2Jzb2xldGVcdTIwMTRmaW5lIHByaW50IGF0IHRoZSBib3R0b20gcmV2ZWFscyBpdCB3YXMgcGFpZCBmb3IgYnkgVHVyYm9UdXRvciBTb2Z0d2FyZSBJbmMuJyxcbiAgICAgICAgY3JlZGliaWxpdHlDbHVlOiAnUmVkIEZsYWcgXHUwMEI3IEhpZGRlbiBjb3Jwb3JhdGUgc3BvbnNvcnNoaXAgJiBjb25mbGljdCBvZiBpbnRlcmVzdC4nLFxuICAgICAgICBjcmVkaWJpbGl0eUxldmVsOiAnbG93JyxcbiAgICAgICAgcmV2aWV3Tm90ZTogJ05hdGl2ZSBhZHZlcnRpc2luZyBwcmV0ZW5kaW5nIHRvIGJlIGpvdXJuYWxpc21cdTIwMTRmaWx0ZXIgaXQgb3V0IScsXG4gICAgICAgIGlzQ2xpY2tiYWl0OiB0cnVlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3Mi1jbGljay0zJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdjbGlja2JhaXQnLFxuICAgICAgICBjYXRlZ29yeUxhYmVsOiAnUnVtb3IgVGhyZWFkJyxcbiAgICAgICAgaGVhZGxpbmU6ICdSVU1PUjogUHJpbmNpcGFscyBTZWNyZXRseSBSZWFkaW5nIFN0dWRlbnQgVGV4dHMgRnJvbSBMb2NrYm94ZXM/IScsXG4gICAgICAgIG91dGxldDogJ0NhbXB1c1doaXNwZXJ6JyxcbiAgICAgICAgZGF0ZTogJ1RodSBcdTAwQjcgMDk6NTUnLFxuICAgICAgICBleGNlcnB0OlxuICAgICAgICAgICdTb21lb25lXHUyMDE5cyBjb3VzaW4gaGVhcmQgbG9ja2JveGVzIHNjYW4gcGhvbmVzIGF1dG9tYXRpY2FsbHkuIChJbiByZWFsaXR5LCB0aGV5IGFyZSBzaW1wbGUgZmFicmljIHBvdWNoZXMgd2l0aCB6ZXJvIGVsZWN0cm9uaWNzLiknLFxuICAgICAgICBjcmVkaWJpbGl0eUNsdWU6ICdSZWQgRmxhZyBcdTAwQjcgVW52ZXJpZmllZCBoZWFyc2F5IGNvbnRyYWRpY3RlZCBieSBiYXNpYyBwaHlzaWNhbCBmYWN0cy4nLFxuICAgICAgICBjcmVkaWJpbGl0eUxldmVsOiAnbG93JyxcbiAgICAgICAgcmV2aWV3Tm90ZTogJ0NsYXNzaWMgaGVhcnNheSBydW1vclx1MjAxNFJlZCBGbGFnIGl0IHNvIHJlYWRlcnMgYXJlblx1MjAxOXQgbWlzbGVkLicsXG4gICAgICAgIGlzQ2xpY2tiYWl0OiB0cnVlLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgd2Vla051bWJlcjogMyxcbiAgICB0aXRsZTogJ0dyZWVuIEJhc2luIFdhdGVyIFBsYW4nLFxuICAgIHRvcGljVGFnOiAnV0VFSyAzIFx1MDBCNyBVUkJBTiBXQVRFUiBDT05TRVJWQVRJT04nLFxuICAgIGJyaWVmaW5nUHJvbXB0OlxuICAgICAgJ1Jlc2Vydm9pciBsZXZlbHMgaGl0IGEgMTAteWVhciBsb3cuIEFzc2VtYmxlIHRoZSBmaW5hbCB0cmlhbmd1bGF0ZWQgYnJpZWZpbmcgdXNpbmcgQk9USCB0aGUgQ3JlZGliaWxpdHkgTGVucyBhbmQgeW91ciBuZXcgQ09OU0VOU1VTIEhJR0hMSUdIVEVSIHRvIHNlcGFyYXRlIHNoYXJlZCBmYWN0cyBmcm9tIHZhbHVlIHRyYWRlLW9mZnMhJyxcbiAgICB0aW1lTGltaXRTZWNvbmRzOiA5NSxcbiAgICB1bmxvY2tlZFRvb2xzOiBbJ3N0YW1wJywgJ2xlbnMnLCAnaGlnaGxpZ2h0ZXInXSxcbiAgICBpbnRyb0V4cGxhbmF0aW9uOiB7XG4gICAgICBpZDogJ3Rvb2xfaGlnaGxpZ2h0ZXJfaW50cm8nLFxuICAgICAgdGl0bGU6ICdOZXcgVG9vbCBVbmxvY2tlZDogQ29uc2Vuc3VzIEhpZ2hsaWdodGVyJyxcbiAgICAgIGJhZGdlOiAnV0VFSyAzIFVQR1JBREUnLFxuICAgICAgYm9keTogJ01hc3RlciBjdXJhdG9ycyBzcG90IFRXTyB0aGluZ3MgYXQgb25jZTogQ09OU0VOU1VTIChzaGFyZWQgZmFjdHMgdGhhdCByZWxpYWJsZSBzb3VyY2VzIGFncmVlIG9uKSBhbmQgRElWRVJHRU5DRSAod2hlcmUgdGhvdWdodGZ1bCB2aWV3cG9pbnRzIHdlaWdoIGRpZmZlcmVudCBzb2x1dGlvbnMpLiBUb2dnbGUgdGhlIENvbnNlbnN1cyBIaWdobGlnaHRlciB0byBzZWUgc2hhcmVkIGZhY3RzIGluIGdvbGQgYW5kIGRpZmZlcmluZyBwcmlvcml0aWVzIGluIHRlYWwhJyxcbiAgICAgIHRpcDogJ0NvbWJpbmUgQ29uc2Vuc3VzIHNvdXJjZXMgKFByaW1hcnkgKyBXaXJlICsgRXhwZXJ0KSB3aXRoIERpdmVyZ2VudCB2aWV3cyAoT3AtRWQgQSArIE9wLUVkIEIpIGZvciBhIDEwMCUgVHJpYW5ndWxhdGVkIEJyaWVmaW5nIScsXG4gICAgICB0b29sSWNvbjogJ2Fzc2V0cy9zcHJpdGVzL3Rvb2xfaGlnaGxpZ2h0ZXIucG5nJyxcbiAgICB9LFxuICAgIGNvbnNlbnN1c1N1bW1hcnk6XG4gICAgICAnVmVyaWZpZWQgc291cmNlcyBhZ3JlZSBHcmVlbiBCYXNpbiByZXNlcnZvaXJzIGFyZSBhdCA1OCUgY2FwYWNpdHkgYWZ0ZXIgdGhyZWUgZHJ5IHdpbnRlcnMsIGFuZCBmaXhpbmcgbXVuaWNpcGFsIHBpcGUgbGVha3MgcGx1cyB0dXJmIHJlYmF0ZXMgY291bGQgc2F2ZSAxOCUgb2YgYW5udWFsIHdhdGVyIHVzZS4nLFxuICAgIGRpdmVyZ2VuY2VTdW1tYXJ5OlxuICAgICAgJ09wLUVkIEEgdXJnZXMgdGllcmVkIHdhdGVyIHByaWNpbmcgYW5kIGxhd24tcmVwbGFjZW1lbnQgcnVsZXMgdG8gY3V0IGRlbWFuZCBxdWlja2x5LCB3aGlsZSBPcC1FZCBCIGZhdm9ycyBpbnZlc3RpbmcgaW4gc3Rvcm13YXRlciBjYXB0dXJlIHBhcmtzIGFuZCByZWN5Y2xlZCB3YXRlciBwbGFudHMgc28gZmFtaWxpZXMgYXJlblx1MjAxOXQgaGl0IHdpdGggaGlnaGVyIGJpbGxzLicsXG4gICAgZG9jdW1lbnRzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAndzMtcHJpbWFyeScsXG4gICAgICAgIGNhdGVnb3J5OiAncHJpbWFyeScsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdQcmltYXJ5IFNvdXJjZScsXG4gICAgICAgIGhlYWRsaW5lOiAnUmVnaW9uYWwgV2F0ZXIgQm9hcmQgSHlkcm9sb2dpY2FsIEJ1bGxldGluICYgTGVhayBBdWRpdCAoUTMpJyxcbiAgICAgICAgb3V0bGV0OiAnU3RhdGUgV2F0ZXIgUmVzb3VyY2VzIERlcHQuJyxcbiAgICAgICAgZGF0ZTogJ01vbiBcdTAwQjcgMDc6NDUnLFxuICAgICAgICBleGNlcnB0OlxuICAgICAgICAgICdSZXNlcnZvaXIgc3RvcmFnZSBzdGFuZHMgYXQgNTglIG9mIGhpc3RvcmljYWwgYXZlcmFnZS4gTXVuaWNpcGFsIGRpc3RyaWJ1dGlvbiBsZWFrcyBhY2NvdW50IGZvciAxMSUgb2YgbG9zc2VzOyByZXNpZGVudGlhbCBvdXRkb29yIGlycmlnYXRpb24gYWNjb3VudHMgZm9yIDQ0JSBvZiBzdW1tZXIgdXNlLicsXG4gICAgICAgIGNyZWRpYmlsaXR5Q2x1ZTogJ1ZlcmlmaWVkIEFnZW5jeSBEYXRhIFx1MDBCNyBEaXJlY3QgcmVzZXJ2b2lyIHNlbnNvciBsb2dzICYgbWV0ZXIgYXVkaXRzLicsXG4gICAgICAgIGNyZWRpYmlsaXR5TGV2ZWw6ICdoaWdoJyxcbiAgICAgICAgY29uc2Vuc3VzTm90ZTogJ0NPTlNFTlNVUzogNTglIHJlc2Vydm9pciBsZXZlbCwgMTElIHBpcGUgbGVhayBsb3NzLCA0NCUgc3VtbWVyIGxhd24gdXNlLicsXG4gICAgICAgIHJldmlld05vdGU6ICdIYXJkIHNlbnNvciBkYXRhXHUyMDE0Z3JvdW5kIHRydXRoIGZvciB0aGUgZW50aXJlIGNpdHkgcGxhbi4nLFxuICAgICAgICBpc0NsaWNrYmFpdDogZmFsc2UsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3czLXdpcmUnLFxuICAgICAgICBjYXRlZ29yeTogJ3dpcmUnLFxuICAgICAgICBjYXRlZ29yeUxhYmVsOiAnV2lyZSBSZXBvcnQnLFxuICAgICAgICBoZWFkbGluZTogJ01heW9yIFByb3Bvc2VzIDMtWWVhciBXYXRlciBSZXNpbGllbmNlIFBhY2thZ2UgQWhlYWQgb2YgRHJ5IFN1bW1lcicsXG4gICAgICAgIG91dGxldDogJ1JlZ2lvbmFsIENpdmljIFdpcmUnLFxuICAgICAgICBkYXRlOiAnVHVlIFx1MDBCNyAxMjozMCcsXG4gICAgICAgIGV4Y2VycHQ6XG4gICAgICAgICAgJ1RoZSBkcmFmdCBwbGFuIHBhaXJzICQzNU0gaW4gYWdpbmcgcGlwZSByZXBhaXJzIHdpdGggdm9sdW50YXJ5IG5hdGl2ZS1nYXJkZW4gcmViYXRlcyBhbmQgYSBwcm9wb3NlZCBzdXJjaGFyZ2Ugb24gdGhlIHRvcCAxMCUgaGlnaGVzdCByZXNpZGVudGlhbCB3YXRlciB1c2Vycy4nLFxuICAgICAgICBjcmVkaWJpbGl0eUNsdWU6ICdTdHJhaWdodC1GYWN0IFdpcmUgXHUwMEI3IFZlcmlmaWVkIGJpbGwgdGV4dCAmIG11bHRpLXBhcnR5IHF1b3Rlcy4nLFxuICAgICAgICBjcmVkaWJpbGl0eUxldmVsOiAnaGlnaCcsXG4gICAgICAgIGNvbnNlbnN1c05vdGU6ICdDT05TRU5TVVM6IENvbmZpcm1zICQzNU0gcGlwZSByZXBhaXJzICsgcmViYXRlICYgc3VyY2hhcmdlIHByb3Bvc2Fscy4nLFxuICAgICAgICByZXZpZXdOb3RlOiAnQWNjdXJhdGUsIGJhbGFuY2VkIHJlcG9ydGluZyBvbiB0aGUgZXhhY3QgcHJvcG9zYWwuJyxcbiAgICAgICAgaXNDbGlja2JhaXQ6IGZhbHNlLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICd3My1leHBlcnQnLFxuICAgICAgICBjYXRlZ29yeTogJ2V4cGVydCcsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdEb21haW4gRXhwZXJ0JyxcbiAgICAgICAgaGVhZGxpbmU6ICdIeWRyb2xvZ2lzdDogQ29tYmluaW5nIExlYWsgUmVwYWlycyBXaXRoIFJhaW53YXRlciBDYXB0dXJlIFdvcmtzIEJlc3QnLFxuICAgICAgICBvdXRsZXQ6ICdGcmVzaHdhdGVyIFNjaWVuY2UgUmV2aWV3JyxcbiAgICAgICAgZGF0ZTogJ1dlZCBcdTAwQjcgMTE6MDAnLFxuICAgICAgICBleGNlcnB0OlxuICAgICAgICAgICdEci4gRWxlbmEgU290bzogRml4aW5nIGxlYWtzIGFuZCBzd2FwcGluZyB0aGlyc3R5IHR1cmYgY3V0cyBkZW1hbmQgYnkgMTglIGZhc3QsIHdoaWxlIHBlcm1lYWJsZSBwYXJrcyByZWNoYXJnZSB1bmRlcmdyb3VuZCBhcXVpZmVycyBmb3IgZnV0dXJlIGRyb3VnaHRzLicsXG4gICAgICAgIGNyZWRpYmlsaXR5Q2x1ZTogJ1BlZXItUmV2aWV3ZWQgSHlkcm9sb2dpc3QgXHUwMEI3IDE1IHllYXJzIGJhc2luIG1vZGVsaW5nIGRhdGEuJyxcbiAgICAgICAgY3JlZGliaWxpdHlMZXZlbDogJ2hpZ2gnLFxuICAgICAgICBjb25zZW5zdXNOb3RlOiAnQ09OU0VOU1VTOiBDb25maXJtcyAxOCUgc2F2aW5ncyBmcm9tIGxlYWsgZml4ZXMgKyBuYXRpdmUgbGFuZHNjYXBpbmcuJyxcbiAgICAgICAgcmV2aWV3Tm90ZTogJ0Nvbm5lY3RzIHNob3J0LXRlcm0gY29uc2VydmF0aW9uIHdpdGggbG9uZy10ZXJtIHN1cHBseSBzY2llbmNlLicsXG4gICAgICAgIGlzQ2xpY2tiYWl0OiBmYWxzZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndzMtb3BlZC1hJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdvcGVkX2EnLFxuICAgICAgICBjYXRlZ29yeUxhYmVsOiAnT3AtRWQgXHUwMEI3IFZpZXcgQScsXG4gICAgICAgIGhlYWRsaW5lOiAnT3BpbmlvbjogRmFpciBUaWVyZWQgUHJpY2luZyBQcm90ZWN0cyBFdmVyeWRheSBGYW1pbGllcyAmIFNhdmVzIFdhdGVyIEZhc3QnLFxuICAgICAgICBvdXRsZXQ6ICdCYXNpbiBDaHJvbmljbGUgT3BpbmlvbicsXG4gICAgICAgIGRhdGU6ICdXZWQgXHUwMEI3IDE1OjUwJyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnS2VlcCBiYXNpYyBob3VzZWhvbGQgd2F0ZXIgYWZmb3JkYWJsZSwgYnV0IGNoYXJnZSBtb3JlIGZvciBnaWFudCBvcm5hbWVudGFsIGxhd25zIGR1cmluZyBkcm91Z2h0LiBDbGVhciBwcmljZSBzaWduYWxzIHdvcmtlZCBpbiBuZWlnaGJvcmluZyBjaXRpZXMgd2l0aGluIG9uZSBzZWFzb24uJyxcbiAgICAgICAgY3JlZGliaWxpdHlDbHVlOiAnTGFiZWxlZCBPcGluaW9uIFx1MDBCNyBXYXRlci1jb25zZXJ2YXRpb24gYWR2b2NhdGUgY2l0aW5nIHJlYWwgY2l0eSBwaWxvdHMuJyxcbiAgICAgICAgY3JlZGliaWxpdHlMZXZlbDogJ29waW5pb24nLFxuICAgICAgICBkaXZlcmdlbmNlTm90ZTogJ0RJVkVSR0VOQ0U6IEZhdm9ycyBmYXN0IGRlbWFuZCByZWR1Y3Rpb24gdmlhIHRpZXJlZCBjb25zZXJ2YXRpb24gcHJpY2luZy4nLFxuICAgICAgICByZXZpZXdOb3RlOiAnQ2xlYXIsIGNvbnN0cnVjdGl2ZSBhcmd1bWVudCBmb3IgZGVtYW5kLXNpZGUgY29uc2VydmF0aW9uLicsXG4gICAgICAgIGlzQ2xpY2tiYWl0OiBmYWxzZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndzMtb3BlZC1iJyxcbiAgICAgICAgY2F0ZWdvcnk6ICdvcGVkX2InLFxuICAgICAgICBjYXRlZ29yeUxhYmVsOiAnT3AtRWQgXHUwMEI3IFZpZXcgQicsXG4gICAgICAgIGhlYWRsaW5lOiAnT3BpbmlvbjogQnVpbGQgU3Rvcm13YXRlciBQYXJrcyAmIFJlY3ljbGVkIFN1cHBseSBCZWZvcmUgUmFpc2luZyBSYXRlcycsXG4gICAgICAgIG91dGxldDogJ0NpdmljIEJ1aWxkZXJzIEZvcnVtJyxcbiAgICAgICAgZGF0ZTogJ1RodSBcdTAwQjcgMDg6MjUnLFxuICAgICAgICBleGNlcnB0OlxuICAgICAgICAgICdMYXJnZSBtdWx0aS1nZW5lcmF0aW9uYWwgaG91c2Vob2xkcyBjYW4gYWNjaWRlbnRhbGx5IGhpdCBoaWdoIHByaWNpbmcgdGllcnMuIExldFx1MjAxOXMgaW52ZXN0IGZpcnN0IGluIHBpcGUgdXBncmFkZXMsIHJlY3ljbGVkIHBhcmsgaXJyaWdhdGlvbiwgYW5kIG5laWdoYm9yaG9vZCByYWluIGdhcmRlbnMuJyxcbiAgICAgICAgY3JlZGliaWxpdHlDbHVlOiAnTGFiZWxlZCBPcGluaW9uIFx1MDBCNyBDb21tdW5pdHkgaG91c2luZyAmIGluZnJhc3RydWN0dXJlIGNvYWxpdGlvbi4nLFxuICAgICAgICBjcmVkaWJpbGl0eUxldmVsOiAnb3BpbmlvbicsXG4gICAgICAgIGRpdmVyZ2VuY2VOb3RlOiAnRElWRVJHRU5DRTogUHJpb3JpdGl6ZXMgc3VwcGx5IGluZnJhc3RydWN0dXJlICYgcHJvdGVjdGluZyBsYXJnZSBob3VzZWhvbGRzLicsXG4gICAgICAgIHJldmlld05vdGU6ICdJbXBvcnRhbnQgZXF1aXR5IHBlcnNwZWN0aXZlXHUyMDE0YmFsYW5jZXMgVmlldyBBIHRob3VnaHRmdWxseS4nLFxuICAgICAgICBpc0NsaWNrYmFpdDogZmFsc2UsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3czLWNsaWNrLTEnLFxuICAgICAgICBjYXRlZ29yeTogJ2NsaWNrYmFpdCcsXG4gICAgICAgIGNhdGVnb3J5TGFiZWw6ICdWaXJhbCBQb3N0JyxcbiAgICAgICAgaGVhZGxpbmU6ICdUQVBTIFJVTk5JTkcgRFJZIEJZIEZSSURBWT8hIFN0b2NrIFVwIG9uIEJvdHRsZWQgV2F0ZXIgTk9XIScsXG4gICAgICAgIG91dGxldDogJ0Rvb21BbGVydCBEYWlseScsXG4gICAgICAgIGRhdGU6ICdUdWUgXHUwMEI3IDIxOjMwJyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnRmFrZSBjb3VudGRvd24gZ3JhcGhpYyBjbGFpbWluZyB0aGUgY2l0eSB3aWxsIHNodXQgb2ZmIGRyaW5raW5nIHdhdGVyIHRoaXMgd2Vla2VuZCEgT2ZmaWNpYWxzIGNvbmZpcm0gZHJpbmtpbmcgc3VwcGx5IGlzIHNlY3VyZSBmb3IgMTgrIG1vbnRocy4nLFxuICAgICAgICBjcmVkaWJpbGl0eUNsdWU6ICdSZWQgRmxhZyBcdTAwQjcgRmFicmljYXRlZCBwYW5pYyBncmFwaGljIGRlc2lnbmVkIGZvciB2aXJhbCBzaGFyZXMuJyxcbiAgICAgICAgY3JlZGliaWxpdHlMZXZlbDogJ2xvdycsXG4gICAgICAgIHJldmlld05vdGU6ICdEYW5nZXJvdXMgcGFuaWMgY2xpY2tiYWl0XHUyMDE0UmVkIEZsYWcgYW5kIHJlbW92ZSBpbW1lZGlhdGVseS4nLFxuICAgICAgICBpc0NsaWNrYmFpdDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndzMtY2xpY2stMicsXG4gICAgICAgIGNhdGVnb3J5OiAnY2xpY2tiYWl0JyxcbiAgICAgICAgY2F0ZWdvcnlMYWJlbDogJ1J1bW9yIFRocmVhZCcsXG4gICAgICAgIGhlYWRsaW5lOiAnSXQgUmFpbmVkIFR1ZXNkYXksIFNvIHRoZSAzLVllYXIgRHJvdWdodCBJcyBUb3RhbGx5IEZha2UhJyxcbiAgICAgICAgb3V0bGV0OiAnU25hcmtGZWVkIFNvY2lhbCcsXG4gICAgICAgIGRhdGU6ICdXZWQgXHUwMEI3IDE4OjE1JyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnQSBzaW5nbGUgYWZ0ZXJub29uIHRodW5kZXJzdG9ybSBmaWxsZWQgbXkgZHJpdmV3YXkgcHVkZGxlXHUyMDE0cHJvb2YgdGhhdCB3YXRlciBzY2llbnRpc3RzIGFyZSBtYWtpbmcgdGhlIHdob2xlIHRoaW5nIHVwIScsXG4gICAgICAgIGNyZWRpYmlsaXR5Q2x1ZTogJ1JlZCBGbGFnIFx1MDBCNyBDb25mdXNlcyBvbmUgZGF5IG9mIGxvY2FsIHdlYXRoZXIgd2l0aCBtdWx0aS15ZWFyIHN0b3JhZ2UuJyxcbiAgICAgICAgY3JlZGliaWxpdHlMZXZlbDogJ2xvdycsXG4gICAgICAgIHJldmlld05vdGU6ICdXZWF0aGVyIHZzLiByZXNlcnZvaXIgc3RvcmFnZSBmYWxsYWN5XHUyMDE0ZmlsdGVyIGl0IG91dCEnLFxuICAgICAgICBpc0NsaWNrYmFpdDogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAndzMtY2xpY2stMycsXG4gICAgICAgIGNhdGVnb3J5OiAnY2xpY2tiYWl0JyxcbiAgICAgICAgY2F0ZWdvcnlMYWJlbDogJ1Nwb25zb3JlZCBBZCcsXG4gICAgICAgIGhlYWRsaW5lOiAnTWlyYWNsZSBZYXJkIFNwcmF5IEN1dHMgV2F0ZXIgVXNlIDk5JSAoRG9jdG9ycyBIYXRlIFRoaXMgVHJpY2shKScsXG4gICAgICAgIG91dGxldDogJ0xhd25NYWdpYyBEZWFscycsXG4gICAgICAgIGRhdGU6ICdUaHUgXHUwMEI3IDEwOjA1JyxcbiAgICAgICAgZXhjZXJwdDpcbiAgICAgICAgICAnQnV5IG91ciAkODkgbXlzdGVyeSBib3R0bGUgdG9kYXkhIFplcm8gbGFiIHRlc3RzLCBnbG93aW5nIGZha2UgcmV2aWV3cywgYW5kIGFuIGFnZ3Jlc3NpdmUgYnV5LW5vdyBwb3B1cC4nLFxuICAgICAgICBjcmVkaWJpbGl0eUNsdWU6ICdSZWQgRmxhZyBcdTAwQjcgVW52ZXJpZmllZCBtaXJhY2xlIHByb2R1Y3QgcGl0Y2ggd2l0aCBmYWtlIHRlc3RpbW9uaWFscy4nLFxuICAgICAgICBjcmVkaWJpbGl0eUxldmVsOiAnbG93JyxcbiAgICAgICAgcmV2aWV3Tm90ZTogJ0NvbW1lcmNpYWwgc2NhbS9hZFx1MjAxNGtlZXAgaXQgZmFyIG91dCBvZiB0aGUgYnJpZWZpbmcgZm9sZGVyLicsXG4gICAgICAgIGlzQ2xpY2tiYWl0OiB0cnVlLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgdHlwZSB7IEJhZGdlSWQsIENhcmRSdW50aW1lU3RhdGUsIERvY3VtZW50Q2FyZCwgV2Vla0NvbmZpZywgV2Vla1Jlc3VsdCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVCcmllZmluZyhcbiAgd2VlazogV2Vla0NvbmZpZyxcbiAgc3RhdGVzOiBNYXA8c3RyaW5nLCBDYXJkUnVudGltZVN0YXRlPixcbiAgdGltZVJlbWFpbmluZzogbnVtYmVyXG4pOiBXZWVrUmVzdWx0IHtcbiAgY29uc3QgYnlJZCA9IG5ldyBNYXA8c3RyaW5nLCBEb2N1bWVudENhcmQ+KHdlZWsuZG9jdW1lbnRzLm1hcCgoZCkgPT4gW2QuaWQsIGRdKSk7XG4gIGNvbnN0IGZvbGRlckNhcmRzOiBEb2N1bWVudENhcmRbXSA9IFtdO1xuICBjb25zdCBkaXNjYXJkQ2FyZHM6IERvY3VtZW50Q2FyZFtdID0gW107XG5cbiAgbGV0IHJlZEZsYWdzQ29ycmVjdCA9IDA7XG4gIGxldCByZWRGbGFnc1dyb25nID0gMDtcblxuICBmb3IgKGNvbnN0IGRvYyBvZiB3ZWVrLmRvY3VtZW50cykge1xuICAgIGNvbnN0IHN0ID0gc3RhdGVzLmdldChkb2MuaWQpO1xuICAgIGlmICghc3QpIGNvbnRpbnVlO1xuICAgIGlmIChzdC5sb2NhdGlvbiA9PT0gJ2ZvbGRlcicpIGZvbGRlckNhcmRzLnB1c2goZG9jKTtcbiAgICBpZiAoc3QubG9jYXRpb24gPT09ICdkaXNjYXJkJykgZGlzY2FyZENhcmRzLnB1c2goZG9jKTtcbiAgICBpZiAoc3QucmVkRmxhZ2dlZCkge1xuICAgICAgaWYgKGRvYy5pc0NsaWNrYmFpdCkgcmVkRmxhZ3NDb3JyZWN0ICs9IDE7XG4gICAgICBlbHNlIHJlZEZsYWdzV3JvbmcgKz0gMTtcbiAgICB9XG4gIH1cblxuICBjb25zdCB0b3RhbENsaWNrYmFpdCA9IHdlZWsuZG9jdW1lbnRzLmZpbHRlcigoZCkgPT4gZC5pc0NsaWNrYmFpdCkubGVuZ3RoO1xuICBjb25zdCBjbGlja2JhaXRJbkZvbGRlciA9IGZvbGRlckNhcmRzLmZpbHRlcigoZCkgPT4gZC5pc0NsaWNrYmFpdCkubGVuZ3RoO1xuICBjb25zdCBjbGlja2JhaXREaXNjYXJkZWQgPSBkaXNjYXJkQ2FyZHMuZmlsdGVyKChkKSA9PiBkLmlzQ2xpY2tiYWl0KS5sZW5ndGg7XG4gIGNvbnN0IGNsaWNrYmFpdEZpbHRlcmVkID0gdG90YWxDbGlja2JhaXQgLSBjbGlja2JhaXRJbkZvbGRlcjtcblxuICBjb25zdCBoYXNQcmltYXJ5ID0gZm9sZGVyQ2FyZHMuc29tZSgoZCkgPT4gZC5jYXRlZ29yeSA9PT0gJ3ByaW1hcnknKTtcbiAgY29uc3QgaGFzV2lyZSA9IGZvbGRlckNhcmRzLnNvbWUoKGQpID0+IGQuY2F0ZWdvcnkgPT09ICd3aXJlJyk7XG4gIGNvbnN0IGhhc0V4cGVydCA9IGZvbGRlckNhcmRzLnNvbWUoKGQpID0+IGQuY2F0ZWdvcnkgPT09ICdleHBlcnQnKTtcbiAgY29uc3QgaGFzT3BFZEEgPSBmb2xkZXJDYXJkcy5zb21lKChkKSA9PiBkLmNhdGVnb3J5ID09PSAnb3BlZF9hJyk7XG4gIGNvbnN0IGhhc09wRWRCID0gZm9sZGVyQ2FyZHMuc29tZSgoZCkgPT4gZC5jYXRlZ29yeSA9PT0gJ29wZWRfYicpO1xuXG4gIC8vIENsYXJpdHkgU2NvcmUgKDAtMTAwKTogZmFjdHVhbCBiYWNrYm9uZSAoUHJpbWFyeSArIFdpcmUgKyBFeHBlcnQpIG1pbnVzIGNsaWNrYmFpdCBwZW5hbHRpZXNcbiAgbGV0IGNsYXJpdHkgPSAwO1xuICBpZiAoaGFzUHJpbWFyeSkgY2xhcml0eSArPSAzODtcbiAgaWYgKGhhc1dpcmUpIGNsYXJpdHkgKz0gMzI7XG4gIGlmIChoYXNFeHBlcnQpIGNsYXJpdHkgKz0gMzA7XG4gIGNsYXJpdHkgLT0gY2xpY2tiYWl0SW5Gb2xkZXIgKiAyODtcbiAgY2xhcml0eSAtPSByZWRGbGFnc1dyb25nICogODtcbiAgY29uc3QgY2xhcml0eVNjb3JlID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBjbGFyaXR5KSk7XG5cbiAgLy8gSW50ZWxsZWN0dWFsIEJhbGFuY2UgU2NvcmUgKDAtMTAwKTogcGFpcmluZyBCT1RIIG9wcG9zaW5nIG9wLWVkcyBhbG9uZ3NpZGUgZmFjdHVhbCBzb3VyY2VzXG4gIGxldCBiYWxhbmNlID0gMDtcbiAgaWYgKGhhc09wRWRBICYmIGhhc09wRWRCKSB7XG4gICAgYmFsYW5jZSA9IDkwO1xuICAgIGlmIChoYXNQcmltYXJ5IHx8IGhhc1dpcmUpIGJhbGFuY2UgPSAxMDA7XG4gIH0gZWxzZSBpZiAoaGFzT3BFZEEgfHwgaGFzT3BFZEIpIHtcbiAgICBiYWxhbmNlID0gNDU7XG4gIH0gZWxzZSBpZiAoZm9sZGVyQ2FyZHMubGVuZ3RoID4gMCAmJiBjbGlja2JhaXRJbkZvbGRlciA9PT0gMCkge1xuICAgIGJhbGFuY2UgPSAyNTtcbiAgfVxuICBiYWxhbmNlIC09IGNsaWNrYmFpdEluRm9sZGVyICogMjA7XG4gIGNvbnN0IGJhbGFuY2VTY29yZSA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgYmFsYW5jZSkpO1xuXG4gIGNvbnN0IHRyaWFuZ3VsYXRlZCA9XG4gICAgaGFzUHJpbWFyeSAmJiBoYXNXaXJlICYmIGhhc0V4cGVydCAmJiBoYXNPcEVkQSAmJiBoYXNPcEVkQiAmJiBjbGlja2JhaXRJbkZvbGRlciA9PT0gMDtcblxuICBjb25zdCBiYWRnZXNFYXJuZWQ6IEJhZGdlSWRbXSA9IFtdO1xuICBpZiAoY2xhcml0eVNjb3JlID49IDg1ICYmIGNsaWNrYmFpdEluRm9sZGVyID09PSAwKSB7XG4gICAgYmFkZ2VzRWFybmVkLnB1c2goJ2NsYXJpdHknKTtcbiAgfVxuICBpZiAoYmFsYW5jZVNjb3JlID49IDkwICYmIGhhc09wRWRBICYmIGhhc09wRWRCICYmIGNsaWNrYmFpdEluRm9sZGVyID09PSAwKSB7XG4gICAgYmFkZ2VzRWFybmVkLnB1c2goJ2JhbGFuY2UnKTtcbiAgfVxuICBpZiAoY2xpY2tiYWl0SW5Gb2xkZXIgPT09IDAgJiYgKHJlZEZsYWdzQ29ycmVjdCA+PSAyIHx8IGNsaWNrYmFpdERpc2NhcmRlZCA+PSAyKSkge1xuICAgIGJhZGdlc0Vhcm5lZC5wdXNoKCdmYWN0Y2hlY2tlcicpO1xuICB9XG5cbiAgY29uc3QgdGltZUJvbnVzID0gZm9sZGVyQ2FyZHMubGVuZ3RoID49IDUgJiYgY2xpY2tiYWl0SW5Gb2xkZXIgPT09IDAgPyBNYXRoLnJvdW5kKHRpbWVSZW1haW5pbmcgKiAyKSA6IDA7XG4gIGNvbnN0IHRvdGFsU2NvcmUgPSBNYXRoLm1heChcbiAgICAwLFxuICAgIE1hdGgucm91bmQoXG4gICAgICBjbGFyaXR5U2NvcmUgKiA1ICtcbiAgICAgICAgYmFsYW5jZVNjb3JlICogNCArXG4gICAgICAgIHJlZEZsYWdzQ29ycmVjdCAqIDc1ICtcbiAgICAgICAgY2xpY2tiYWl0RGlzY2FyZGVkICogNDAgK1xuICAgICAgICAodHJpYW5ndWxhdGVkID8gMjUwIDogMCkgK1xuICAgICAgICB0aW1lQm9udXMgLVxuICAgICAgICByZWRGbGFnc1dyb25nICogNDBcbiAgICApXG4gICk7XG5cbiAgY29uc3QgZmVlZGJhY2tJdGVtczogV2Vla1Jlc3VsdFsnZmVlZGJhY2tJdGVtcyddID0gW107XG4gIGZvciAoY29uc3QgZG9jIG9mIGZvbGRlckNhcmRzKSB7XG4gICAgZmVlZGJhY2tJdGVtcy5wdXNoKHtcbiAgICAgIGhlYWRsaW5lOiBkb2MuaGVhZGxpbmUsXG4gICAgICBjYXRlZ29yeUxhYmVsOiBkb2MuY2F0ZWdvcnlMYWJlbCxcbiAgICAgIG91dGNvbWU6IGRvYy5pc0NsaWNrYmFpdCA/ICdiYWQnIDogJ2dvb2QnLFxuICAgICAgZGV0YWlsOiBkb2MuaXNDbGlja2JhaXRcbiAgICAgICAgPyBgQ2xpY2tiYWl0IHNsaXBwZWQgaW50byB0aGUgZm9sZGVyISAke2RvYy5yZXZpZXdOb3RlfWBcbiAgICAgICAgOiBgRmlsZWQgaW4gYnJpZWZpbmc6ICR7ZG9jLnJldmlld05vdGV9YCxcbiAgICB9KTtcbiAgfVxuXG4gIC8vIE5vdGUgYW55IG1pc3NpbmcgdmVyaWZpZWQgc291cmNlcyBzbyBwbGF5ZXJzIGxlYXJuIHdoYXQgd291bGQgY29tcGxldGUgdHJpYW5ndWxhdGlvblxuICBmb3IgKGNvbnN0IGRvYyBvZiB3ZWVrLmRvY3VtZW50cykge1xuICAgIGlmICghZG9jLmlzQ2xpY2tiYWl0ICYmICFmb2xkZXJDYXJkcy5zb21lKChmKSA9PiBmLmlkID09PSBkb2MuaWQpKSB7XG4gICAgICBmZWVkYmFja0l0ZW1zLnB1c2goe1xuICAgICAgICBoZWFkbGluZTogZG9jLmhlYWRsaW5lLFxuICAgICAgICBjYXRlZ29yeUxhYmVsOiBkb2MuY2F0ZWdvcnlMYWJlbCxcbiAgICAgICAgb3V0Y29tZTogJ3dhcm4nLFxuICAgICAgICBkZXRhaWw6IGBMZWZ0IG91dCBvZiBmb2xkZXIgXHUyMDE0IGFkZGluZyB0aGlzICR7ZG9jLmNhdGVnb3J5TGFiZWx9IGJvb3N0cyB0cmlhbmd1bGF0aW9uLmAsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICAvLyBLZWVwIHJlZmVyZW5jZSB0byBieUlkIGNsZWFuXG4gIHZvaWQgYnlJZDtcblxuICByZXR1cm4ge1xuICAgIHdlZWtOdW1iZXI6IHdlZWsud2Vla051bWJlcixcbiAgICBjbGFyaXR5U2NvcmUsXG4gICAgYmFsYW5jZVNjb3JlLFxuICAgIGNsaWNrYmFpdEZpbHRlcmVkLFxuICAgIHRvdGFsQ2xpY2tiYWl0LFxuICAgIHJlZEZsYWdzQ29ycmVjdCxcbiAgICByZWRGbGFnc1dyb25nLFxuICAgIHRyaWFuZ3VsYXRlZCxcbiAgICB0b3RhbFNjb3JlLFxuICAgIGJhZGdlc0Vhcm5lZCxcbiAgICBmZWVkYmFja0l0ZW1zLFxuICB9O1xufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgdHlwZSB7IEJhZGdlSWQsIFBsYXllclNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3NpZ25hbF9icmllZmluZ19wcm9maWxlX3YxJztcbmNvbnN0IFZBTElEX0JBREdFUzogUmVhZG9ubHlTZXQ8QmFkZ2VJZD4gPSBuZXcgU2V0KFsnY2xhcml0eScsICdiYWxhbmNlJywgJ2ZhY3RjaGVja2VyJ10pO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBQbGF5ZXJTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaGVzdFdlZWtVbmxvY2tlZDogMSxcbiAgdG90YWxTY29yZTogMCxcbiAgYmFkZ2VzOiBbXSxcbiAgYmVzdFdlZWtTY29yZXM6IHt9LFxuICBzZWVuRXhwbGFuYXRpb25zOiBbXSxcbiAgdHV0b3JpYWxDb21wbGV0ZWQ6IGZhbHNlLFxufTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRQcm9maWxlKCk6IFByb21pc2U8UGxheWVyU2F2ZURhdGE+IHtcbiAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8UGxheWVyU2F2ZURhdGE+IHwgbnVsbD4oU0FWRV9LRVksIG51bGwpO1xuICBpZiAoIXJhdyB8fCB0eXBlb2YgcmF3ICE9PSAnb2JqZWN0Jykge1xuICAgIHJldHVybiBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgfVxuICBjb25zdCBoaWdoZXN0V2VlayA9XG4gICAgTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoZXN0V2Vla1VubG9ja2VkKSAmJiAocmF3LmhpZ2hlc3RXZWVrVW5sb2NrZWQgYXMgbnVtYmVyKSA+PSAxXG4gICAgICA/IE1hdGgubWluKDMsIE1hdGguZmxvb3IocmF3LmhpZ2hlc3RXZWVrVW5sb2NrZWQgYXMgbnVtYmVyKSlcbiAgICAgIDogMTtcbiAgY29uc3QgdG90YWxTY29yZSA9IE51bWJlci5pc0Zpbml0ZShyYXcudG90YWxTY29yZSkgPyBNYXRoLm1heCgwLCBNYXRoLmZsb29yKHJhdy50b3RhbFNjb3JlIGFzIG51bWJlcikpIDogMDtcbiAgY29uc3QgYmFkZ2VzID0gQXJyYXkuaXNBcnJheShyYXcuYmFkZ2VzKVxuICAgID8gcmF3LmJhZGdlcy5maWx0ZXIoKGIpOiBiIGlzIEJhZGdlSWQgPT4gVkFMSURfQkFER0VTLmhhcyhiIGFzIEJhZGdlSWQpKVxuICAgIDogW107XG4gIGNvbnN0IGJlc3RXZWVrU2NvcmVzOiBSZWNvcmQ8bnVtYmVyLCBudW1iZXI+ID0ge307XG4gIGlmIChyYXcuYmVzdFdlZWtTY29yZXMgJiYgdHlwZW9mIHJhdy5iZXN0V2Vla1Njb3JlcyA9PT0gJ29iamVjdCcpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhyYXcuYmVzdFdlZWtTY29yZXMpKSB7XG4gICAgICBjb25zdCB3ayA9IE51bWJlcihrKTtcbiAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUod2spICYmIE51bWJlci5pc0Zpbml0ZSh2KSkge1xuICAgICAgICBiZXN0V2Vla1Njb3Jlc1t3a10gPSBNYXRoLm1heCgwLCBNYXRoLmZsb29yKHYgYXMgbnVtYmVyKSk7XG4gICAgICB9XG4gICAgfVxuICB9XG4gIGNvbnN0IHNlZW5FeHBsYW5hdGlvbnMgPSBBcnJheS5pc0FycmF5KHJhdy5zZWVuRXhwbGFuYXRpb25zKVxuICAgID8gcmF3LnNlZW5FeHBsYW5hdGlvbnMuZmlsdGVyKChpZCk6IGlkIGlzIHN0cmluZyA9PiB0eXBlb2YgaWQgPT09ICdzdHJpbmcnKVxuICAgIDogW107XG5cbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGhpZ2hlc3RXZWVrVW5sb2NrZWQ6IGhpZ2hlc3RXZWVrLFxuICAgIHRvdGFsU2NvcmUsXG4gICAgYmFkZ2VzOiBBcnJheS5mcm9tKG5ldyBTZXQoYmFkZ2VzKSksXG4gICAgYmVzdFdlZWtTY29yZXMsXG4gICAgc2VlbkV4cGxhbmF0aW9uczogQXJyYXkuZnJvbShuZXcgU2V0KHNlZW5FeHBsYW5hdGlvbnMpKSxcbiAgICB0dXRvcmlhbENvbXBsZXRlZDogQm9vbGVhbihyYXcudHV0b3JpYWxDb21wbGV0ZWQpLFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVByb2ZpbGUocHJvZmlsZTogUGxheWVyU2F2ZURhdGEpOiBQcm9taXNlPHZvaWQ+IHtcbiAgYXdhaXQgc2F2ZVN0YXRlKFNBVkVfS0VZLCBwcm9maWxlKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGJpbmRBdXRvU2F2ZShnZXRQcm9maWxlOiAoKSA9PiBQbGF5ZXJTYXZlRGF0YSk6ICgpID0+IHZvaWQge1xuICByZXR1cm4gcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBbU0FWRV9LRVldOiBnZXRQcm9maWxlKCkgfSksIHtcbiAgICBpbnRlcnZhbE1zOiAxMjAwMCxcbiAgfSk7XG59XG4iLCAiaW1wb3J0IGdzYXAgZnJvbSAnZ3NhcCc7XG5pbXBvcnQgeyBEZXNrQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IERlc2tDYW52YXMgfSBmcm9tICcuL2NhbnZhcyc7XG5pbXBvcnQgeyBHTE9TU0FSWV9URVJNUywgZ2V0R2xvc3NhcnlCeUlkIH0gZnJvbSAnLi9kYXRhL2dsb3NzYXJ5JztcbmltcG9ydCB7IFdFRUtTIH0gZnJvbSAnLi9kYXRhL3dlZWtzJztcbmltcG9ydCB7IGV2YWx1YXRlQnJpZWZpbmcgfSBmcm9tICcuL3Njb3JpbmcnO1xuaW1wb3J0IHsgYmluZEF1dG9TYXZlLCBERUZBVUxUX1NBVkUsIGxvYWRQcm9maWxlLCBzYXZlUHJvZmlsZSB9IGZyb20gJy4vc3RvcmFnZSc7XG5pbXBvcnQgdHlwZSB7XG4gIEJhZGdlSWQsXG4gIENhcmRSdW50aW1lU3RhdGUsXG4gIERvY3VtZW50Q2FyZCxcbiAgR2FtZUhhbmRsZSxcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFBsYXllclNhdmVEYXRhLFxuICBUb29sSWQsXG4gIFdlZWtDb25maWcsXG4gIFdlZWtSZXN1bHQsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgQWN0aXZlTW9kYWwge1xuICBraW5kOiAnZXhwbGFuYXRpb24nIHwgJ2dsb3NzYXJ5JyB8ICd0ZXJtJyB8ICdkaXNjYXJkX3Jldmlldyc7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIGJhZGdlPzogc3RyaW5nO1xuICBib2R5Pzogc3RyaW5nO1xuICB0aXA/OiBzdHJpbmc7XG4gIHRvb2xJY29uPzogc3RyaW5nO1xuICB0ZXJtSWQ/OiBzdHJpbmc7XG59XG5cbmNvbnN0IEJBREdFX01FVEE6IFJlY29yZDxCYWRnZUlkLCB7IG5hbWU6IHN0cmluZzsgZGVzYzogc3RyaW5nOyBpY29uOiBzdHJpbmcgfT4gPSB7XG4gIGNsYXJpdHk6IHtcbiAgICBuYW1lOiAnQ2xhcml0eScsXG4gICAgZGVzYzogJ0J1aWx0IGEgdmVyaWZpZWQgZmFjdHVhbCBiYWNrYm9uZSB3aXRoIHplcm8gY2xpY2tiYWl0LicsXG4gICAgaWNvbjogJ2Fzc2V0cy9zcHJpdGVzL2JhZGdlX2NsYXJpdHkucG5nJyxcbiAgfSxcbiAgYmFsYW5jZToge1xuICAgIG5hbWU6ICdJbnRlbGxlY3R1YWwgQmFsYW5jZScsXG4gICAgZGVzYzogJ1BhaXJlZCBib3RoIG9wcG9zaW5nIG9wLWVkcyBhbG9uZ3NpZGUgdmVyaWZpZWQgZmFjdHMuJyxcbiAgICBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvYmFkZ2VfYmFsYW5jZS5wbmcnLFxuICB9LFxuICBmYWN0Y2hlY2tlcjoge1xuICAgIG5hbWU6ICdGYWN0LUNoZWNrZXInLFxuICAgIGRlc2M6ICdSZWQtZmxhZ2dlZCBhbmQgZmlsdGVyZWQgbWlzbGVhZGluZyBjbGlja2JhaXQgJiBydW1vcnMuJyxcbiAgICBpY29uOiAnYXNzZXRzL3Nwcml0ZXMvYmFkZ2VfZmFjdGNoZWNrZXIucG5nJyxcbiAgfSxcbn07XG5cbmNsYXNzIFNpZ25hbEJyaWVmaW5nR2FtZSB7XG4gIHByaXZhdGUgYXBwRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRlc2tDYW52YXM6IERlc2tDYW52YXM7XG4gIHByaXZhdGUgYXVkaW86IERlc2tBdWRpbztcbiAgcHJpdmF0ZSBwcm9maWxlOiBQbGF5ZXJTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzZWxlY3RlZFdlZWtOdW0gPSAxO1xuICBwcml2YXRlIGN1cnJlbnRXZWVrOiBXZWVrQ29uZmlnID0gV0VFS1NbMF07XG4gIHByaXZhdGUgY2FyZFN0YXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBDYXJkUnVudGltZVN0YXRlPigpO1xuICBwcml2YXRlIHRpbWVSZW1haW5pbmcgPSA5NTtcbiAgcHJpdmF0ZSBsYXN0VGlja1NlY29uZCA9IC0xO1xuICBwcml2YXRlIHBhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIGFjdGl2ZVRvb2w6IFRvb2xJZCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxlbnNFbmFibGVkID0gZmFsc2U7XG4gIHByaXZhdGUgaGlnaGxpZ2h0ZXJFbmFibGVkID0gZmFsc2U7XG4gIHByaXZhdGUgdHV0b3JpYWxTdGVwID0gMDsgLy8gMCA9IGluYWN0aXZlLCAxID0gZmlsZSBwcmltYXJ5LCAyID0gZmxhZyAmIGRpc2NhcmQgY2xpY2tiYWl0LCAzID0gcGFpciBvcC1lZHNcbiAgcHJpdmF0ZSBhY3RpdmVNb2RhbDogQWN0aXZlTW9kYWwgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0UmVzdWx0OiBXZWVrUmVzdWx0IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2Vzc2lvblNjb3JlID0gMDtcbiAgcHJpdmF0ZSB0b2FzdFRleHQgPSAnJztcbiAgcHJpdmF0ZSB0b2FzdFRpbWVvdXQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIC8vIFBvaW50ZXIgZHJhZyBzdGF0ZVxuICBwcml2YXRlIGRyYWdDYXJkSWQ6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdHaG9zdEVsOiBIVE1MRWxlbWVudCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdTdGFydFggPSAwO1xuICBwcml2YXRlIGRyYWdTdGFydFkgPSAwO1xuICBwcml2YXRlIGRyYWdnaW5nID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdEZyYW1lTXMgPSAwO1xuICBwcml2YXRlIHVuc3ViQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKGNhbnZhc0VsOiBIVE1MQ2FudmFzRWxlbWVudCwgYXBwRWw6IEhUTUxFbGVtZW50KSB7XG4gICAgdGhpcy5hcHBFbCA9IGFwcEVsO1xuICAgIHRoaXMuZGVza0NhbnZhcyA9IG5ldyBEZXNrQ2FudmFzKGNhbnZhc0VsKTtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IERlc2tBdWRpbygpO1xuICAgIHRoaXMuYmluZEdsb2JhbElucHV0cygpO1xuICAgIHRoaXMucmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICAgICAgYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICAgICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCAxMjAwKSksXG4gICAgICAgIF0pO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gQ29udGludWUgd2l0aCBmYWxsYmFjayBmb250IG1ldHJpY3MgaWYgbmVlZGVkXG4gICAgfVxuXG4gICAgdGhpcy5wcm9maWxlID0gYXdhaXQgbG9hZFByb2ZpbGUoKTtcbiAgICB0aGlzLnNlbGVjdGVkV2Vla051bSA9IE1hdGgubWluKHRoaXMucHJvZmlsZS5oaWdoZXN0V2Vla1VubG9ja2VkLCBXRUVLUy5sZW5ndGgpO1xuICAgIHRoaXMudW5zdWJBdXRvU2F2ZSA9IGJpbmRBdXRvU2F2ZSgoKSA9PiB0aGlzLnByb2ZpbGUpO1xuXG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgICB0aGlzLmxhc3RGcmFtZU1zID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSgodCkgPT4gdGhpcy5sb29wKHQpKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9vcChub3dNczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjEsIE1hdGgubWF4KDAsIChub3dNcyAtIHRoaXMubGFzdEZyYW1lTXMpIC8gMTAwMCkpO1xuICAgIHRoaXMubGFzdEZyYW1lTXMgPSBub3dNcztcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB0aGlzLmRlc2tDYW52YXMucmVuZGVyKCk7XG4gICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSgodCkgPT4gdGhpcy5sb29wKHQpKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZGVza0NhbnZhcy5zdGVwKGR0KTtcblxuICAgIGlmIChcbiAgICAgIHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiZcbiAgICAgICF0aGlzLnBhdXNlZCAmJlxuICAgICAgIXRoaXMuYWN0aXZlTW9kYWwgJiZcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID09PSAwXG4gICAgKSB7XG4gICAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVSZW1haW5pbmcgLSBkdCk7XG4gICAgICBjb25zdCBzZWMgPSBNYXRoLmNlaWwodGhpcy50aW1lUmVtYWluaW5nKTtcbiAgICAgIHRoaXMudXBkYXRlVGltZXJEb20oc2VjKTtcblxuICAgICAgaWYgKHNlYyA8PSAxNSAmJiBzZWMgPiAwICYmIHNlYyAhPT0gdGhpcy5sYXN0VGlja1NlY29uZCkge1xuICAgICAgICB0aGlzLmxhc3RUaWNrU2Vjb25kID0gc2VjO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RpY2snLCB7IHZvbHVtZTogMC40NSwgaml0dGVyOiAwLjAxIH0pO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMudGltZVJlbWFpbmluZyA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3VibWl0QnJpZWZpbmcoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRpbWVyRG9tKHNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZWwgPSB0aGlzLmFwcEVsLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KCdbZGF0YS1odWQtdGltZXJdJyk7XG4gICAgaWYgKCFlbCkgcmV0dXJuO1xuICAgIGNvbnN0IG1pbnMgPSBNYXRoLmZsb29yKHNlYyAvIDYwKTtcbiAgICBjb25zdCByZW0gPSBzZWMgJSA2MDtcbiAgICBjb25zdCBmb3JtYXR0ZWQgPSBgJHttaW5zfToke3JlbS50b1N0cmluZygpLnBhZFN0YXJ0KDIsICcwJyl9YDtcbiAgICBpZiAoZWwudGV4dENvbnRlbnQgIT09IGZvcm1hdHRlZCkge1xuICAgICAgZWwudGV4dENvbnRlbnQgPSBmb3JtYXR0ZWQ7XG4gICAgfVxuICAgIGVsLmNsYXNzTGlzdC50b2dnbGUoJ3VyZ2VudCcsIHNlYyA8PSAxNSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRXZWVrKHdlZWtOdW0/OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgY29uc3QgdGFyZ2V0TnVtID0gd2Vla051bSA/PyB0aGlzLnNlbGVjdGVkV2Vla051bTtcbiAgICBjb25zdCBmb3VuZCA9IFdFRUtTLmZpbmQoKHcpID0+IHcud2Vla051bWJlciA9PT0gdGFyZ2V0TnVtKSA/PyBXRUVLU1swXTtcbiAgICB0aGlzLmN1cnJlbnRXZWVrID0gZm91bmQ7XG4gICAgdGhpcy5zZWxlY3RlZFdlZWtOdW0gPSBmb3VuZC53ZWVrTnVtYmVyO1xuXG4gICAgdGhpcy5jYXJkU3RhdGVzLmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCBkb2Mgb2YgZm91bmQuZG9jdW1lbnRzKSB7XG4gICAgICB0aGlzLmNhcmRTdGF0ZXMuc2V0KGRvYy5pZCwge1xuICAgICAgICBpZDogZG9jLmlkLFxuICAgICAgICBsb2NhdGlvbjogJ2Rlc2snLFxuICAgICAgICBzbG90SW5kZXg6IG51bGwsXG4gICAgICAgIHJlZEZsYWdnZWQ6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy50aW1lUmVtYWluaW5nID0gZm91bmQudGltZUxpbWl0U2Vjb25kcztcbiAgICB0aGlzLmxhc3RUaWNrU2Vjb25kID0gLTE7XG4gICAgdGhpcy5hY3RpdmVUb29sID0gbnVsbDtcbiAgICB0aGlzLmxlbnNFbmFibGVkID0gZmFsc2U7XG4gICAgdGhpcy5oaWdobGlnaHRlckVuYWJsZWQgPSBmYWxzZTtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMubGFzdFJlc3VsdCA9IG51bGw7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9IG51bGw7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG5cbiAgICBpZiAoZm91bmQud2Vla051bWJlciA9PT0gMSAmJiAhdGhpcy5wcm9maWxlLnR1dG9yaWFsQ29tcGxldGVkKSB7XG4gICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDE7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMDtcbiAgICAgIGlmIChcbiAgICAgICAgZm91bmQuaW50cm9FeHBsYW5hdGlvbiAmJlxuICAgICAgICAhdGhpcy5wcm9maWxlLnNlZW5FeHBsYW5hdGlvbnMuaW5jbHVkZXMoZm91bmQuaW50cm9FeHBsYW5hdGlvbi5pZClcbiAgICAgICkge1xuICAgICAgICB0aGlzLnByb2ZpbGUuc2VlbkV4cGxhbmF0aW9ucy5wdXNoKGZvdW5kLmludHJvRXhwbGFuYXRpb24uaWQpO1xuICAgICAgICB0aGlzLmFjdGl2ZU1vZGFsID0ge1xuICAgICAgICAgIGtpbmQ6ICdleHBsYW5hdGlvbicsXG4gICAgICAgICAgdGl0bGU6IGZvdW5kLmludHJvRXhwbGFuYXRpb24udGl0bGUsXG4gICAgICAgICAgYmFkZ2U6IGZvdW5kLmludHJvRXhwbGFuYXRpb24uYmFkZ2UsXG4gICAgICAgICAgYm9keTogZm91bmQuaW50cm9FeHBsYW5hdGlvbi5ib2R5LFxuICAgICAgICAgIHRpcDogZm91bmQuaW50cm9FeHBsYW5hdGlvbi50aXAsXG4gICAgICAgICAgdG9vbEljb246IGZvdW5kLmludHJvRXhwbGFuYXRpb24udG9vbEljb24sXG4gICAgICAgIH07XG4gICAgICAgIHZvaWQgc2F2ZVByb2ZpbGUodGhpcy5wcm9maWxlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3BpY2t1cCcpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGdldEZvbGRlckNhcmRzKCk6IERvY3VtZW50Q2FyZFtdIHtcbiAgICBjb25zdCBmaWxsZWQ6IHsgc2xvdDogbnVtYmVyOyBkb2M6IERvY3VtZW50Q2FyZCB9W10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IGRvYyBvZiB0aGlzLmN1cnJlbnRXZWVrLmRvY3VtZW50cykge1xuICAgICAgY29uc3Qgc3QgPSB0aGlzLmNhcmRTdGF0ZXMuZ2V0KGRvYy5pZCk7XG4gICAgICBpZiAoc3Q/LmxvY2F0aW9uID09PSAnZm9sZGVyJyAmJiBzdC5zbG90SW5kZXggIT09IG51bGwpIHtcbiAgICAgICAgZmlsbGVkLnB1c2goeyBzbG90OiBzdC5zbG90SW5kZXgsIGRvYyB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgZmlsbGVkLnNvcnQoKGEsIGIpID0+IGEuc2xvdCAtIGIuc2xvdCk7XG4gICAgcmV0dXJuIGZpbGxlZC5tYXAoKGl0ZW0pID0+IGl0ZW0uZG9jKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0TmV4dE9wZW5TbG90KCk6IG51bWJlciB8IG51bGwge1xuICAgIGNvbnN0IHVzZWQgPSBuZXcgU2V0PG51bWJlcj4oKTtcbiAgICBmb3IgKGNvbnN0IHN0IG9mIHRoaXMuY2FyZFN0YXRlcy52YWx1ZXMoKSkge1xuICAgICAgaWYgKHN0LmxvY2F0aW9uID09PSAnZm9sZGVyJyAmJiBzdC5zbG90SW5kZXggIT09IG51bGwpIHtcbiAgICAgICAgdXNlZC5hZGQoc3Quc2xvdEluZGV4KTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA1OyBpKyspIHtcbiAgICAgIGlmICghdXNlZC5oYXMoaSkpIHJldHVybiBpO1xuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgZmlsZUNhcmQoY2FyZElkOiBzdHJpbmcsIGNsaWVudFg/OiBudW1iZXIsIGNsaWVudFk/OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkb2MgPSB0aGlzLmN1cnJlbnRXZWVrLmRvY3VtZW50cy5maW5kKChkKSA9PiBkLmlkID09PSBjYXJkSWQpO1xuICAgIGNvbnN0IHN0ID0gdGhpcy5jYXJkU3RhdGVzLmdldChjYXJkSWQpO1xuICAgIGlmICghZG9jIHx8ICFzdCkgcmV0dXJuO1xuXG4gICAgaWYgKHN0LmxvY2F0aW9uID09PSAnZm9sZGVyJykgcmV0dXJuO1xuICAgIGNvbnN0IHNsb3QgPSB0aGlzLmdldE5leHRPcGVuU2xvdCgpO1xuICAgIGlmIChzbG90ID09PSBudWxsKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Vycm9yJyk7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnQnJpZWZpbmcgRm9sZGVyIGlzIGZ1bGwgKDUvNSkuIFJlbW92ZSBhIGNhcmQgdG8gc3dhcC4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBzdC5sb2NhdGlvbiA9ICdmb2xkZXInO1xuICAgIHN0LnNsb3RJbmRleCA9IHNsb3Q7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdmb2xkZXInKTtcbiAgICBpZiAoY2xpZW50WCAhPT0gdW5kZWZpbmVkICYmIGNsaWVudFkgIT09IHVuZGVmaW5lZCkge1xuICAgICAgdGhpcy5kZXNrQ2FudmFzLnNwYXduQnVyc3QoY2xpZW50WCwgY2xpZW50WSwgJ2ZvbGRlcicpO1xuICAgIH1cblxuICAgIGlmIChkb2MuaXNDbGlja2JhaXQpIHtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KCdDYXJlZnVsISBEb3VibGUtY2hlY2sgdGhhdCBoZWFkbGluZVx1MjAxNGlzIGl0IHZlcmlmaWVkIG9yIGNsaWNrYmFpdD8nKTtcbiAgICB9IGVsc2UgaWYgKGRvYy5jYXRlZ29yeSA9PT0gJ29wZWRfYScgfHwgZG9jLmNhdGVnb3J5ID09PSAnb3BlZF9iJykge1xuICAgICAgY29uc3QgZm9sZGVyRG9jcyA9IHRoaXMuZ2V0Rm9sZGVyQ2FyZHMoKTtcbiAgICAgIGNvbnN0IGhhc0EgPSBmb2xkZXJEb2NzLnNvbWUoKGQpID0+IGQuY2F0ZWdvcnkgPT09ICdvcGVkX2EnKTtcbiAgICAgIGNvbnN0IGhhc0IgPSBmb2xkZXJEb2NzLnNvbWUoKGQpID0+IGQuY2F0ZWdvcnkgPT09ICdvcGVkX2InKTtcbiAgICAgIGlmIChoYXNBICYmIGhhc0IpIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdiYWRnZScsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgICAgICB0aGlzLnNob3dUb2FzdCgnSW50ZWxsZWN0dWFsIEJhbGFuY2UhIEJvdGggb3Bwb3NpbmcgT3AtRWRzIHBhaXJlZC4nKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmFkdmFuY2VUdXRvcmlhbElmTWF0Y2hlZCgnZmlsZScsIGRvYyk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmV0dXJuQ2FyZFRvRGVzayhjYXJkSWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHN0ID0gdGhpcy5jYXJkU3RhdGVzLmdldChjYXJkSWQpO1xuICAgIGlmICghc3QpIHJldHVybjtcbiAgICBzdC5sb2NhdGlvbiA9ICdkZXNrJztcbiAgICBzdC5zbG90SW5kZXggPSBudWxsO1xuICAgIHRoaXMuYXVkaW8ucGxheSgncGlja3VwJyk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgZGlzY2FyZENhcmQoY2FyZElkOiBzdHJpbmcsIGNsaWVudFg/OiBudW1iZXIsIGNsaWVudFk/OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkb2MgPSB0aGlzLmN1cnJlbnRXZWVrLmRvY3VtZW50cy5maW5kKChkKSA9PiBkLmlkID09PSBjYXJkSWQpO1xuICAgIGNvbnN0IHN0ID0gdGhpcy5jYXJkU3RhdGVzLmdldChjYXJkSWQpO1xuICAgIGlmICghZG9jIHx8ICFzdCkgcmV0dXJuO1xuXG4gICAgc3QubG9jYXRpb24gPSAnZGlzY2FyZCc7XG4gICAgc3Quc2xvdEluZGV4ID0gbnVsbDtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Rpc2NhcmQnKTtcbiAgICBpZiAoY2xpZW50WCAhPT0gdW5kZWZpbmVkICYmIGNsaWVudFkgIT09IHVuZGVmaW5lZCkge1xuICAgICAgdGhpcy5kZXNrQ2FudmFzLnNwYXduQnVyc3QoY2xpZW50WCwgY2xpZW50WSwgJ2Rpc2NhcmQnKTtcbiAgICB9XG5cbiAgICBpZiAoZG9jLmlzQ2xpY2tiYWl0KSB7XG4gICAgICB0aGlzLnNob3dUb2FzdChcbiAgICAgICAgc3QucmVkRmxhZ2dlZFxuICAgICAgICAgID8gJ0NsaWNrYmFpdCBSZWQtRmxhZ2dlZCAmIGZpbHRlcmVkISAoKzc1IGJvbnVzKSdcbiAgICAgICAgICA6ICdDbGlja2JhaXQgZGlzY2FyZGVkISBUaXA6IFJlZC1GbGFnIGl0IGZpcnN0IGZvciBib251cyBhY2N1cmFjeS4nXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNob3dUb2FzdCgnUmVsaWFibGUgc291cmNlIGRpc2NhcmRlZFx1MjAxNGNsaWNrIERpc2NhcmQgVHJheSB0byByZWNvdmVyIGlmIG5lZWRlZC4nKTtcbiAgICB9XG5cbiAgICB0aGlzLmFkdmFuY2VUdXRvcmlhbElmTWF0Y2hlZCgnZGlzY2FyZCcsIGRvYyk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlUmVkRmxhZyhjYXJkSWQ6IHN0cmluZywgY2xpZW50WD86IG51bWJlciwgY2xpZW50WT86IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGRvYyA9IHRoaXMuY3VycmVudFdlZWsuZG9jdW1lbnRzLmZpbmQoKGQpID0+IGQuaWQgPT09IGNhcmRJZCk7XG4gICAgY29uc3Qgc3QgPSB0aGlzLmNhcmRTdGF0ZXMuZ2V0KGNhcmRJZCk7XG4gICAgaWYgKCFkb2MgfHwgIXN0KSByZXR1cm47XG5cbiAgICBzdC5yZWRGbGFnZ2VkID0gIXN0LnJlZEZsYWdnZWQ7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdzdGFtcCcpO1xuICAgIGlmIChjbGllbnRYICE9PSB1bmRlZmluZWQgJiYgY2xpZW50WSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICB0aGlzLmRlc2tDYW52YXMuc3Bhd25CdXJzdChjbGllbnRYLCBjbGllbnRZLCAnc3RhbXAnKTtcbiAgICB9XG5cbiAgICBpZiAoc3QucmVkRmxhZ2dlZCkge1xuICAgICAgdGhpcy5zaG93VG9hc3QoXG4gICAgICAgIGRvYy5pc0NsaWNrYmFpdFxuICAgICAgICAgID8gJ1JFRCBGTEFHIHN0YW1wZWQhIE5vdyBkaXNjYXJkIHRoaXMgY2xpY2tiYWl0IGludG8gdGhlIERpc2NhcmQgVHJheS4nXG4gICAgICAgICAgOiAnUkVEIEZMQUcgc3RhbXBlZCEgV2FpdFx1MjAxNGNoZWNrIGlmIHRoaXMgc291cmNlIGlzIGFjdHVhbGx5IHJlbGlhYmxlLidcbiAgICAgICk7XG4gICAgfVxuXG4gICAgdGhpcy5hZHZhbmNlVHV0b3JpYWxJZk1hdGNoZWQoJ2ZsYWcnLCBkb2MpO1xuICAgIHRoaXMucmVuZGVyKCk7XG5cbiAgICBjb25zdCBzdGFtcGVkRWwgPSB0aGlzLmFwcEVsLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KGBbZGF0YS1jYXJkLWlkPVwiJHtjYXJkSWR9XCJdIC5yZWQtZmxhZy1zdGFtcC1tYXJrYCk7XG4gICAgaWYgKHN0YW1wZWRFbCkge1xuICAgICAgZ3NhcC5mcm9tVG8oXG4gICAgICAgIHN0YW1wZWRFbCxcbiAgICAgICAgeyBzY2FsZTogMS45LCBvcGFjaXR5OiAwLCByb3RhdGlvbjogLTIyIH0sXG4gICAgICAgIHsgc2NhbGU6IDEsIG9wYWNpdHk6IDEsIHJvdGF0aW9uOiAtMTAsIGR1cmF0aW9uOiAwLjI0LCBlYXNlOiAnYmFjay5vdXQoMiknIH1cbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVUb29sKHRvb2w6IFRvb2xJZCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5jdXJyZW50V2Vlay51bmxvY2tlZFRvb2xzLmluY2x1ZGVzKHRvb2wpKSB7XG4gICAgICB0aGlzLnNob3dUb2FzdChcbiAgICAgICAgdG9vbCA9PT0gJ2xlbnMnXG4gICAgICAgICAgPyAnVW5sb2NrcyBpbiBXZWVrIDI6IENyZWRpYmlsaXR5IExlbnMhJ1xuICAgICAgICAgIDogJ1VubG9ja3MgaW4gV2VlayAzOiBDb25zZW5zdXMgSGlnaGxpZ2h0ZXIhJ1xuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3Rvb2wnKTtcbiAgICBpZiAodG9vbCA9PT0gJ3N0YW1wJykge1xuICAgICAgdGhpcy5hY3RpdmVUb29sID0gdGhpcy5hY3RpdmVUb29sID09PSAnc3RhbXAnID8gbnVsbCA6ICdzdGFtcCc7XG4gICAgICB0aGlzLnNob3dUb2FzdChcbiAgICAgICAgdGhpcy5hY3RpdmVUb29sID09PSAnc3RhbXAnXG4gICAgICAgICAgPyAnUmVkIEZsYWcgU3RhbXAgYWN0aXZlXHUyMDE0Y2xpY2sgYW55IGRvY3VtZW50IHRvIHN0YW1wIGl0ISdcbiAgICAgICAgICA6ICdSZWQgRmxhZyBTdGFtcCBwdXQgYmFjayBvbiBkZXNrLidcbiAgICAgICk7XG4gICAgfSBlbHNlIGlmICh0b29sID09PSAnbGVucycpIHtcbiAgICAgIHRoaXMubGVuc0VuYWJsZWQgPSAhdGhpcy5sZW5zRW5hYmxlZDtcbiAgICAgIHRoaXMuc2hvd1RvYXN0KFxuICAgICAgICB0aGlzLmxlbnNFbmFibGVkXG4gICAgICAgICAgPyAnQ3JlZGliaWxpdHkgTGVucyBPTjogaW5zcGVjdGluZyBmdW5kaW5nICYgc291cmNlIHZlcmlmaWNhdGlvbiBjbHVlcy4nXG4gICAgICAgICAgOiAnQ3JlZGliaWxpdHkgTGVucyBPRkYuJ1xuICAgICAgKTtcbiAgICB9IGVsc2UgaWYgKHRvb2wgPT09ICdoaWdobGlnaHRlcicpIHtcbiAgICAgIHRoaXMuaGlnaGxpZ2h0ZXJFbmFibGVkID0gIXRoaXMuaGlnaGxpZ2h0ZXJFbmFibGVkO1xuICAgICAgdGhpcy5zaG93VG9hc3QoXG4gICAgICAgIHRoaXMuaGlnaGxpZ2h0ZXJFbmFibGVkXG4gICAgICAgICAgPyAnQ29uc2Vuc3VzIEhpZ2hsaWdodGVyIE9OOiBnb2xkID0gc2hhcmVkIGZhY3RzLCBibHVlID0gZGl2ZXJnaW5nIHZpZXdzLidcbiAgICAgICAgICA6ICdDb25zZW5zdXMgSGlnaGxpZ2h0ZXIgT0ZGLidcbiAgICAgICk7XG4gICAgfVxuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUdXRvcmlhbElmTWF0Y2hlZChhY3Rpb246ICdmaWxlJyB8ICdmbGFnJyB8ICdkaXNjYXJkJywgZG9jOiBEb2N1bWVudENhcmQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDEgJiYgYWN0aW9uID09PSAnZmlsZScgJiYgZG9jLmNhdGVnb3J5ID09PSAncHJpbWFyeScpIHtcbiAgICAgIHRoaXMudHV0b3JpYWxTdGVwID0gMjtcbiAgICB9IGVsc2UgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAyICYmIGRvYy5pc0NsaWNrYmFpdCkge1xuICAgICAgY29uc3Qgc3QgPSB0aGlzLmNhcmRTdGF0ZXMuZ2V0KGRvYy5pZCk7XG4gICAgICBpZiAoc3Q/LnJlZEZsYWdnZWQgJiYgc3QubG9jYXRpb24gPT09ICdkaXNjYXJkJykge1xuICAgICAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDM7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMyAmJiBhY3Rpb24gPT09ICdmaWxlJykge1xuICAgICAgY29uc3QgZm9sZGVyRG9jcyA9IHRoaXMuZ2V0Rm9sZGVyQ2FyZHMoKTtcbiAgICAgIGNvbnN0IGhhc0EgPSBmb2xkZXJEb2NzLnNvbWUoKGQpID0+IGQuY2F0ZWdvcnkgPT09ICdvcGVkX2EnKTtcbiAgICAgIGNvbnN0IGhhc0IgPSBmb2xkZXJEb2NzLnNvbWUoKGQpID0+IGQuY2F0ZWdvcnkgPT09ICdvcGVkX2InKTtcbiAgICAgIGlmIChoYXNBICYmIGhhc0IpIHtcbiAgICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgICAgICB0aGlzLnByb2ZpbGUudHV0b3JpYWxDb21wbGV0ZWQgPSB0cnVlO1xuICAgICAgICB2b2lkIHNhdmVQcm9maWxlKHRoaXMucHJvZmlsZSk7XG4gICAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSB7XG4gICAgICAgICAga2luZDogJ2V4cGxhbmF0aW9uJyxcbiAgICAgICAgICB0aXRsZTogJ1RyaWFuZ3VsYXRpb24gVW5sb2NrZWQhJyxcbiAgICAgICAgICBiYWRnZTogJ1RVVE9SSUFMIENPTVBMRVRFJyxcbiAgICAgICAgICBib2R5OiAnR3JlYXQgd29yayEgWW91IGZpbGVkIGEgUHJpbWFyeSBTb3VyY2UsIFJlZC1GbGFnZ2VkICYgZGlzY2FyZGVkIENsaWNrYmFpdCwgYW5kIGJhbGFuY2VkIGJvdGggT3Bwb3NpbmcgT3AtRWRzLiBOb3cgYWRkIHRoZSBXaXJlIFJlcG9ydCBhbmQgRG9tYWluIEV4cGVydCB0byBjb21wbGV0ZSB5b3VyIDUtc291cmNlIEJyaWVmaW5nIEZvbGRlciBiZWZvcmUgdGhlIHRpbWVyIHJ1bnMgb3V0IScsXG4gICAgICAgICAgdGlwOiAnQ2xpY2sgXCJTdWJtaXQgQnJpZWZpbmdcIiBvbmNlIGFsbCA1IHNsb3RzIGFyZSBmaWxsZWQgdG8gZWFybiBDbGFyaXR5LCBJbnRlbGxlY3R1YWwgQmFsYW5jZSwgYW5kIEZhY3QtQ2hlY2tlciBiYWRnZXMuJyxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3VibWl0QnJpZWZpbmcoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCByZXN1bHQgPSBldmFsdWF0ZUJyaWVmaW5nKHRoaXMuY3VycmVudFdlZWssIHRoaXMuY2FyZFN0YXRlcywgdGhpcy50aW1lUmVtYWluaW5nKTtcbiAgICB0aGlzLmxhc3RSZXN1bHQgPSByZXN1bHQ7XG4gICAgdGhpcy5zZXNzaW9uU2NvcmUgKz0gcmVzdWx0LnRvdGFsU2NvcmU7XG4gICAgdGhpcy5zY3JlZW4gPSAncmV2aWV3JztcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0gbnVsbDtcbiAgICB0aGlzLnR1dG9yaWFsU3RlcCA9IDA7XG5cbiAgICAvLyBQZXJzaXN0IHByb2dyZXNzaW9uICYgYmFkZ2VzXG4gICAgdGhpcy5wcm9maWxlLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICB0aGlzLnByb2ZpbGUudG90YWxTY29yZSA9IE1hdGgubWF4KHRoaXMucHJvZmlsZS50b3RhbFNjb3JlLCB0aGlzLnNlc3Npb25TY29yZSk7XG4gICAgY29uc3QgcHJldkJlc3QgPSB0aGlzLnByb2ZpbGUuYmVzdFdlZWtTY29yZXNbdGhpcy5jdXJyZW50V2Vlay53ZWVrTnVtYmVyXSA/PyAwO1xuICAgIHRoaXMucHJvZmlsZS5iZXN0V2Vla1Njb3Jlc1t0aGlzLmN1cnJlbnRXZWVrLndlZWtOdW1iZXJdID0gTWF0aC5tYXgocHJldkJlc3QsIHJlc3VsdC50b3RhbFNjb3JlKTtcbiAgICBmb3IgKGNvbnN0IGIgb2YgcmVzdWx0LmJhZGdlc0Vhcm5lZCkge1xuICAgICAgaWYgKCF0aGlzLnByb2ZpbGUuYmFkZ2VzLmluY2x1ZGVzKGIpKSB7XG4gICAgICAgIHRoaXMucHJvZmlsZS5iYWRnZXMucHVzaChiKTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHJlc3VsdC5jbGFyaXR5U2NvcmUgPj0gNTAgJiYgdGhpcy5jdXJyZW50V2Vlay53ZWVrTnVtYmVyIDwgV0VFS1MubGVuZ3RoKSB7XG4gICAgICB0aGlzLnByb2ZpbGUuaGlnaGVzdFdlZWtVbmxvY2tlZCA9IE1hdGgubWF4KFxuICAgICAgICB0aGlzLnByb2ZpbGUuaGlnaGVzdFdlZWtVbmxvY2tlZCxcbiAgICAgICAgdGhpcy5jdXJyZW50V2Vlay53ZWVrTnVtYmVyICsgMVxuICAgICAgKTtcbiAgICB9XG4gICAgdm9pZCBzYXZlUHJvZmlsZSh0aGlzLnByb2ZpbGUpO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5KHJlc3VsdC5iYWRnZXNFYXJuZWQubGVuZ3RoID4gMCA/ICdjb21wbGV0ZScgOiAnZm9sZGVyJyk7XG4gICAgaWYgKHJlc3VsdC5iYWRnZXNFYXJuZWQubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5kZXNrQ2FudmFzLnNwYXduQnVyc3Qod2luZG93LmlubmVyV2lkdGggKiAwLjUsIHdpbmRvdy5pbm5lckhlaWdodCAqIDAuMzUsICdjb25mZXR0aScpO1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dUb2FzdChtc2c6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMudG9hc3RUZXh0ID0gbXNnO1xuICAgIGNvbnN0IGV4aXN0aW5nID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcignLnRvYXN0LW1zZycpO1xuICAgIGlmIChleGlzdGluZykgZXhpc3RpbmcucmVtb3ZlKCk7XG4gICAgY29uc3QgdG9hc3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICB0b2FzdC5jbGFzc05hbWUgPSAndG9hc3QtbXNnJztcbiAgICB0b2FzdC50ZXh0Q29udGVudCA9IG1zZztcbiAgICBkb2N1bWVudC5ib2R5LmFwcGVuZENoaWxkKHRvYXN0KTtcbiAgICBnc2FwLmZyb21Ubyh0b2FzdCwgeyB5OiAxNCwgb3BhY2l0eTogMCB9LCB7IHk6IDAsIG9wYWNpdHk6IDEsIGR1cmF0aW9uOiAwLjE4IH0pO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZW91dCAhPT0gbnVsbCkgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZW91dCk7XG4gICAgdGhpcy50b2FzdFRpbWVvdXQgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBnc2FwLnRvKHRvYXN0LCB7XG4gICAgICAgIG9wYWNpdHk6IDAsXG4gICAgICAgIHk6IDgsXG4gICAgICAgIGR1cmF0aW9uOiAwLjIsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHRvYXN0LnJlbW92ZSgpLFxuICAgICAgfSk7XG4gICAgfSwgMjYwMCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRHbG9iYWxJbnB1dHMoKTogdm9pZCB7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhcnRXZWVrKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnICYmIHRoaXMuYWN0aXZlTW9kYWwpIHtcbiAgICAgICAgdGhpcy5hY3RpdmVNb2RhbCA9IG51bGw7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnMScpIHtcbiAgICAgICAgdGhpcy50b2dnbGVUb29sKCdzdGFtcCcpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzInKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlVG9vbCgnbGVucycpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJzMnKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlVG9vbCgnaGlnaGxpZ2h0ZXInKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ2cnKSB7XG4gICAgICAgIHRoaXMub3Blbkdsb3NzYXJ5KCk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5LnRvTG93ZXJDYXNlKCkgPT09ICdtJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFbnRlcicgJiYgIXRoaXMuYWN0aXZlTW9kYWwgJiYgdGhpcy5nZXRGb2xkZXJDYXJkcygpLmxlbmd0aCA9PT0gNSkge1xuICAgICAgICB0aGlzLnN1Ym1pdEJyaWVmaW5nKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4gdGhpcy5vblBvaW50ZXJNb3ZlKGUpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKGUpID0+IHRoaXMub25Qb2ludGVyVXAoZSkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgKGUpID0+IHRoaXMub25Qb2ludGVyVXAoZSkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydENhcmREcmFnKGU6IFBvaW50ZXJFdmVudCwgY2FyZElkOiBzdHJpbmcsIGNhcmRFbDogSFRNTEVsZW1lbnQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5hY3RpdmVUb29sID09PSAnc3RhbXAnKSByZXR1cm47XG4gICAgaWYgKChlLnRhcmdldCBhcyBIVE1MRWxlbWVudCkuY2xvc2VzdCgnYnV0dG9uJykpIHJldHVybjtcbiAgICB0aGlzLmRyYWdDYXJkSWQgPSBjYXJkSWQ7XG4gICAgdGhpcy5kcmFnU3RhcnRYID0gZS5jbGllbnRYO1xuICAgIHRoaXMuZHJhZ1N0YXJ0WSA9IGUuY2xpZW50WTtcbiAgICB0aGlzLmRyYWdnaW5nID0gZmFsc2U7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgY29uc3QgZ2hvc3QgPSBjYXJkRWwuY2xvbmVOb2RlKHRydWUpIGFzIEhUTUxFbGVtZW50O1xuICAgIGdob3N0LmNsYXNzTGlzdC5hZGQoJ2RyYWctZ2hvc3QnKTtcbiAgICBnaG9zdC5zdHlsZS5sZWZ0ID0gYCR7ZS5jbGllbnRYIC0gMTIwfXB4YDtcbiAgICBnaG9zdC5zdHlsZS50b3AgPSBgJHtlLmNsaWVudFkgLSA0MH1weGA7XG4gICAgZ2hvc3Quc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICBkb2N1bWVudC5ib2R5LmFwcGVuZENoaWxkKGdob3N0KTtcbiAgICB0aGlzLmRyYWdHaG9zdEVsID0gZ2hvc3Q7XG4gIH1cblxuICBwcml2YXRlIG9uUG9pbnRlck1vdmUoZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmRyYWdDYXJkSWQgfHwgIXRoaXMuZHJhZ0dob3N0RWwpIHJldHVybjtcbiAgICBjb25zdCBkeCA9IGUuY2xpZW50WCAtIHRoaXMuZHJhZ1N0YXJ0WDtcbiAgICBjb25zdCBkeSA9IGUuY2xpZW50WSAtIHRoaXMuZHJhZ1N0YXJ0WTtcbiAgICBpZiAoIXRoaXMuZHJhZ2dpbmcgJiYgTWF0aC5oeXBvdChkeCwgZHkpID4gOCkge1xuICAgICAgdGhpcy5kcmFnZ2luZyA9IHRydWU7XG4gICAgICB0aGlzLmRyYWdHaG9zdEVsLnN0eWxlLmRpc3BsYXkgPSAnYmxvY2snO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdwaWNrdXAnLCB7IHZvbHVtZTogMC41IH0pO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuZHJhZ2dpbmcpIHJldHVybjtcblxuICAgIHRoaXMuZHJhZ0dob3N0RWwuc3R5bGUubGVmdCA9IGAke2UuY2xpZW50WCAtIDEyMH1weGA7XG4gICAgdGhpcy5kcmFnR2hvc3RFbC5zdHlsZS50b3AgPSBgJHtlLmNsaWVudFkgLSA0MH1weGA7XG5cbiAgICBjb25zdCBmb2xkZXJFbCA9IHRoaXMuYXBwRWwucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJ1tkYXRhLWRyb3AtZm9sZGVyXScpO1xuICAgIGNvbnN0IGRpc2NhcmRFbCA9IHRoaXMuYXBwRWwucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJ1tkYXRhLWRyb3AtZGlzY2FyZF0nKTtcbiAgICBpZiAoZm9sZGVyRWwpIHtcbiAgICAgIGNvbnN0IHIgPSBmb2xkZXJFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGZvbGRlckVsLmNsYXNzTGlzdC50b2dnbGUoXG4gICAgICAgICdkcm9wLWFjdGl2ZScsXG4gICAgICAgIGUuY2xpZW50WCA+PSByLmxlZnQgJiYgZS5jbGllbnRYIDw9IHIucmlnaHQgJiYgZS5jbGllbnRZID49IHIudG9wICYmIGUuY2xpZW50WSA8PSByLmJvdHRvbVxuICAgICAgKTtcbiAgICB9XG4gICAgaWYgKGRpc2NhcmRFbCkge1xuICAgICAgY29uc3QgciA9IGRpc2NhcmRFbC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGRpc2NhcmRFbC5jbGFzc0xpc3QudG9nZ2xlKFxuICAgICAgICAnZHJvcC1hY3RpdmUnLFxuICAgICAgICBlLmNsaWVudFggPj0gci5sZWZ0ICYmIGUuY2xpZW50WCA8PSByLnJpZ2h0ICYmIGUuY2xpZW50WSA+PSByLnRvcCAmJiBlLmNsaWVudFkgPD0gci5ib3R0b21cbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvblBvaW50ZXJVcChlOiBQb2ludGVyRXZlbnQpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZHJhZ0NhcmRJZCkgcmV0dXJuO1xuICAgIGNvbnN0IGNhcmRJZCA9IHRoaXMuZHJhZ0NhcmRJZDtcbiAgICBjb25zdCB3YXNEcmFnZ2luZyA9IHRoaXMuZHJhZ2dpbmc7XG5cbiAgICB0aGlzLmRyYWdDYXJkSWQgPSBudWxsO1xuICAgIHRoaXMuZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICBpZiAodGhpcy5kcmFnR2hvc3RFbCkge1xuICAgICAgdGhpcy5kcmFnR2hvc3RFbC5yZW1vdmUoKTtcbiAgICAgIHRoaXMuZHJhZ0dob3N0RWwgPSBudWxsO1xuICAgIH1cblxuICAgIGNvbnN0IGZvbGRlckVsID0gdGhpcy5hcHBFbC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignW2RhdGEtZHJvcC1mb2xkZXJdJyk7XG4gICAgY29uc3QgZGlzY2FyZEVsID0gdGhpcy5hcHBFbC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignW2RhdGEtZHJvcC1kaXNjYXJkXScpO1xuICAgIGZvbGRlckVsPy5jbGFzc0xpc3QucmVtb3ZlKCdkcm9wLWFjdGl2ZScpO1xuICAgIGRpc2NhcmRFbD8uY2xhc3NMaXN0LnJlbW92ZSgnZHJvcC1hY3RpdmUnKTtcblxuICAgIGlmICghd2FzRHJhZ2dpbmcpIHJldHVybjtcblxuICAgIGlmIChmb2xkZXJFbCkge1xuICAgICAgY29uc3QgciA9IGZvbGRlckVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgaWYgKGUuY2xpZW50WCA+PSByLmxlZnQgJiYgZS5jbGllbnRYIDw9IHIucmlnaHQgJiYgZS5jbGllbnRZID49IHIudG9wICYmIGUuY2xpZW50WSA8PSByLmJvdHRvbSkge1xuICAgICAgICB0aGlzLmZpbGVDYXJkKGNhcmRJZCwgZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChkaXNjYXJkRWwpIHtcbiAgICAgIGNvbnN0IHIgPSBkaXNjYXJkRWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAoZS5jbGllbnRYID49IHIubGVmdCAmJiBlLmNsaWVudFggPD0gci5yaWdodCAmJiBlLmNsaWVudFkgPj0gci50b3AgJiYgZS5jbGllbnRZIDw9IHIuYm90dG9tKSB7XG4gICAgICAgIHRoaXMuZGlzY2FyZENhcmQoY2FyZElkLCBlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG9wZW5HbG9zc2FyeSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3BpY2t1cCcsIHsgdm9sdW1lOiAwLjUgfSk7XG4gICAgdGhpcy5hY3RpdmVNb2RhbCA9IHtcbiAgICAgIGtpbmQ6ICdnbG9zc2FyeScsXG4gICAgICB0aXRsZTogJ0VkaXRvcmlhbCBHbG9zc2FyeScsXG4gICAgICBiYWRnZTogJ1BMQUlOLUxBTkdVQUdFIEdVSURFJyxcbiAgICB9O1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5UZXJtUG9wdXAoY2F0ZWdvcnk6IERvY3VtZW50Q2FyZFsnY2F0ZWdvcnknXSk6IHZvaWQge1xuICAgIGNvbnN0IGtleSA9IGNhdGVnb3J5ID09PSAnb3BlZF9hJyB8fCBjYXRlZ29yeSA9PT0gJ29wZWRfYicgPyAnb3BlZCcgOiBjYXRlZ29yeTtcbiAgICBjb25zdCB0ZXJtID0gZ2V0R2xvc3NhcnlCeUlkKGtleSk7XG4gICAgaWYgKCF0ZXJtKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby5wbGF5KCdwaWNrdXAnLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0ge1xuICAgICAga2luZDogJ3Rlcm0nLFxuICAgICAgdGl0bGU6IHRlcm0udGVybSxcbiAgICAgIGJhZGdlOiAnU09VUkNFIERFRklOSVRJT04nLFxuICAgICAgYm9keTogdGVybS5wbGFpbkV4cGxhbmF0aW9uLFxuICAgICAgdGlwOiBgSW4gcmVhbCBsaWZlOiAke3Rlcm0ucmVhbExpZmVUaXB9YCxcbiAgICAgIHRlcm1JZDogdGVybS5pZCxcbiAgICB9O1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIG9wZW5EaXNjYXJkUmVjb3ZlcnkoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdwaWNrdXAnLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICB0aGlzLmFjdGl2ZU1vZGFsID0ge1xuICAgICAga2luZDogJ2Rpc2NhcmRfcmV2aWV3JyxcbiAgICAgIHRpdGxlOiAnRGlzY2FyZCBUcmF5JyxcbiAgICAgIGJhZGdlOiAnRklMVEVSRUQgSVRFTVMnLFxuICAgIH07XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5hcHBFbC5pbm5lckhUTUwgPSB0aGlzLnJlbmRlclRpdGxlSHRtbCgpO1xuICAgICAgdGhpcy53aXJlVGl0bGVFdmVudHMoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdyZXZpZXcnICYmIHRoaXMubGFzdFJlc3VsdCkge1xuICAgICAgdGhpcy5hcHBFbC5pbm5lckhUTUwgPSB0aGlzLnJlbmRlckRlc2tIdG1sKCkgKyB0aGlzLnJlbmRlclJldmlld01vZGFsSHRtbCh0aGlzLmxhc3RSZXN1bHQpO1xuICAgICAgdGhpcy53aXJlUmV2aWV3RXZlbnRzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5hcHBFbC5pbm5lckhUTUwgPVxuICAgICAgdGhpcy5yZW5kZXJEZXNrSHRtbCgpICsgKHRoaXMuYWN0aXZlTW9kYWwgPyB0aGlzLnJlbmRlck1vZGFsSHRtbCh0aGlzLmFjdGl2ZU1vZGFsKSA6ICcnKTtcbiAgICB0aGlzLndpcmVEZXNrRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpdGxlSHRtbCgpOiBzdHJpbmcge1xuICAgIGNvbnN0IGFsbEJhZGdlczogQmFkZ2VJZFtdID0gWydjbGFyaXR5JywgJ2JhbGFuY2UnLCAnZmFjdGNoZWNrZXInXTtcbiAgICBjb25zdCBiYWRnZUljb25zID0gYWxsQmFkZ2VzXG4gICAgICAubWFwKChpZCkgPT4ge1xuICAgICAgICBjb25zdCBlYXJuZWQgPSB0aGlzLnByb2ZpbGUuYmFkZ2VzLmluY2x1ZGVzKGlkKTtcbiAgICAgICAgcmV0dXJuIGA8aW1nIGNsYXNzPVwidGl0bGUtYmFkZ2UtbWluaSAke2Vhcm5lZCA/ICcnIDogJ2xvY2tlZCd9XCIgc3JjPVwiJHtCQURHRV9NRVRBW2lkXS5pY29ufVwiIGFsdD1cIiR7QkFER0VfTUVUQVtpZF0ubmFtZX1cIiB0aXRsZT1cIiR7QkFER0VfTUVUQVtpZF0ubmFtZX0ke2Vhcm5lZCA/ICcgKEVhcm5lZCknIDogJyAoTG9ja2VkKSd9XCIgLz5gO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIGNvbnN0IHdlZWtCdXR0b25zID0gV0VFS1MubWFwKCh3aykgPT4ge1xuICAgICAgY29uc3QgdW5sb2NrZWQgPSB3ay53ZWVrTnVtYmVyIDw9IHRoaXMucHJvZmlsZS5oaWdoZXN0V2Vla1VubG9ja2VkO1xuICAgICAgY29uc3Qgc2VsZWN0ZWQgPSB3ay53ZWVrTnVtYmVyID09PSB0aGlzLnNlbGVjdGVkV2Vla051bTtcbiAgICAgIGNvbnN0IGJlc3QgPSB0aGlzLnByb2ZpbGUuYmVzdFdlZWtTY29yZXNbd2sud2Vla051bWJlcl07XG4gICAgICByZXR1cm4gYFxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwid2Vlay1waWxsICR7c2VsZWN0ZWQgPyAnc2VsZWN0ZWQnIDogJyd9XCIgZGF0YS1zZWxlY3Qtd2Vlaz1cIiR7d2sud2Vla051bWJlcn1cIiAke3VubG9ja2VkID8gJycgOiAnZGlzYWJsZWQnfT5cbiAgICAgICAgICA8c3Ryb25nPldFRUsgJHt3ay53ZWVrTnVtYmVyfSR7YmVzdCA/IGAgXHUwMEI3ICR7YmVzdH0gcHRzYCA6ICcnfTwvc3Ryb25nPlxuICAgICAgICAgICR7d2sudGl0bGV9XG4gICAgICAgIDwvYnV0dG9uPlxuICAgICAgYDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtc2NyZWVuXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1mb2xkZXItY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1raWNrZXJcIj5XRUVLTFkgTkVXU1JPT00gU0lNVUxBVElPTjwvZGl2PlxuICAgICAgICAgIDxoMSBjbGFzcz1cInRpdGxlLW1hc3RoZWFkXCI+U2lnbmFsIEJyaWVmaW5nIERlc2s8L2gxPlxuICAgICAgICAgIDxwIGNsYXNzPVwidGl0bGUtc3VidGl0bGVcIj5cbiAgICAgICAgICAgIEN1cmF0ZSBhIGJhbGFuY2VkIDxzdHJvbmc+NS1zb3VyY2UgYnJpZWZpbmcgZm9sZGVyPC9zdHJvbmc+IGJlZm9yZSBkZWFkbGluZS4gQ29tYmluZVxuICAgICAgICAgICAgPHN0cm9uZz5QcmltYXJ5IERhdGE8L3N0cm9uZz4sIDxzdHJvbmc+V2lyZSBOZXdzPC9zdHJvbmc+LCA8c3Ryb25nPkRvbWFpbiBFeHBlcnRzPC9zdHJvbmc+LFxuICAgICAgICAgICAgYW5kIDxzdHJvbmc+T3Bwb3NpbmcgT3AtRWRzPC9zdHJvbmc+XHUyMDE0d2hpbGUgUmVkLUZsYWdnaW5nIHNlbnNhdGlvbmFsIGNsaWNrYmFpdC5cbiAgICAgICAgICA8L3A+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtcGlsbGFyc1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBpbGxhci1jaGlwXCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+MS4gVFJJQU5HVUxBVEU8L3N0cm9uZz5cbiAgICAgICAgICAgICAgVmVyaWZ5IGZhY3RzIGFjcm9zcyBwcmltYXJ5IHJlY29yZHMsIHdpcmUgbmV3cyAmYW1wOyBleHBlcnRzLlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlsbGFyLWNoaXBcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz4yLiBCQUxBTkNFIFZJRVdTPC9zdHJvbmc+XG4gICAgICAgICAgICAgIFBhaXIgT3AtRWQgVmlldyBBICZhbXA7IFZpZXcgQiB0byBzcG90IHZhbHVlIHRyYWRlLW9mZnMuXG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwaWxsYXItY2hpcFwiPlxuICAgICAgICAgICAgICA8c3Ryb25nPjMuIEZJTFRFUiBOT0lTRTwvc3Ryb25nPlxuICAgICAgICAgICAgICBTdGFtcCBjbGlja2JhaXQgd2l0aCBSZWQgRmxhZ3MgJmFtcDsgdG9zcyBpdCBpbiB0aGUgRGlzY2FyZCBUcmF5LlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYmFkZ2VzLXJvd1wiPlxuICAgICAgICAgICAgJHtiYWRnZUljb25zfVxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZTogMTIuNXB4OyBjb2xvcjogIzNhMzEyMjtcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz5DdXJhdG9yIFByb2ZpbGU6PC9zdHJvbmc+ICR7dGhpcy5wcm9maWxlLmJhZGdlcy5sZW5ndGh9LzMgQmFkZ2VzIEVhcm5lZFxuICAgICAgICAgICAgICAke3RoaXMucHJvZmlsZS50b3RhbFNjb3JlID4gMCA/IGAgXHUwMEI3IEJlc3QgU2NvcmU6ICR7dGhpcy5wcm9maWxlLnRvdGFsU2NvcmV9YCA6ICcnfVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwid2Vlay1zZWxlY3RvclwiPiR7d2Vla0J1dHRvbnN9PC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5XCIgZGF0YS1zdGFydC1idG4+U3RhcnQgQnJpZWZpbmcgXHUyMTkyPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGRhdGEtb3Blbi1nbG9zc2FyeS10aXRsZT4/IEdsb3NzYXJ5PC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRGVza0h0bWwoKTogc3RyaW5nIHtcbiAgICBjb25zdCBmb2xkZXJEb2NzID0gdGhpcy5nZXRGb2xkZXJDYXJkcygpO1xuICAgIGNvbnN0IGRlc2tEb2NzID0gdGhpcy5jdXJyZW50V2Vlay5kb2N1bWVudHMuZmlsdGVyKFxuICAgICAgKGQpID0+IHRoaXMuY2FyZFN0YXRlcy5nZXQoZC5pZCk/LmxvY2F0aW9uID09PSAnZGVzaydcbiAgICApO1xuICAgIGNvbnN0IGRpc2NhcmRDb3VudCA9IHRoaXMuY3VycmVudFdlZWsuZG9jdW1lbnRzLmZpbHRlcihcbiAgICAgIChkKSA9PiB0aGlzLmNhcmRTdGF0ZXMuZ2V0KGQuaWQpPy5sb2NhdGlvbiA9PT0gJ2Rpc2NhcmQnXG4gICAgKS5sZW5ndGg7XG5cbiAgICBjb25zdCBoYXNQcmltYXJ5ID0gZm9sZGVyRG9jcy5zb21lKChkKSA9PiBkLmNhdGVnb3J5ID09PSAncHJpbWFyeScpO1xuICAgIGNvbnN0IGhhc1dpcmUgPSBmb2xkZXJEb2NzLnNvbWUoKGQpID0+IGQuY2F0ZWdvcnkgPT09ICd3aXJlJyk7XG4gICAgY29uc3QgaGFzRXhwZXJ0ID0gZm9sZGVyRG9jcy5zb21lKChkKSA9PiBkLmNhdGVnb3J5ID09PSAnZXhwZXJ0Jyk7XG4gICAgY29uc3QgaGFzT3BFZEEgPSBmb2xkZXJEb2NzLnNvbWUoKGQpID0+IGQuY2F0ZWdvcnkgPT09ICdvcGVkX2EnKTtcbiAgICBjb25zdCBoYXNPcEVkQiA9IGZvbGRlckRvY3Muc29tZSgoZCkgPT4gZC5jYXRlZ29yeSA9PT0gJ29wZWRfYicpO1xuICAgIGNvbnN0IGJhbGFuY2VkID0gaGFzT3BFZEEgJiYgaGFzT3BFZEI7XG5cbiAgICBjb25zdCBzZWMgPSBNYXRoLmNlaWwodGhpcy50aW1lUmVtYWluaW5nKTtcbiAgICBjb25zdCBtaW5zID0gTWF0aC5mbG9vcihzZWMgLyA2MCk7XG4gICAgY29uc3QgcmVtID0gc2VjICUgNjA7XG4gICAgY29uc3QgdGltZXJTdHIgPSBgJHttaW5zfToke3JlbS50b1N0cmluZygpLnBhZFN0YXJ0KDIsICcwJyl9YDtcblxuICAgIGNvbnN0IHR1dG9yaWFsQmFubmVyID0gdGhpcy5yZW5kZXJUdXRvcmlhbEJhbm5lckh0bWwoKTtcblxuICAgIGNvbnN0IGNhcmRzSHRtbCA9IGRlc2tEb2NzXG4gICAgICAubWFwKChkb2MpID0+IHtcbiAgICAgICAgY29uc3Qgc3QgPSB0aGlzLmNhcmRTdGF0ZXMuZ2V0KGRvYy5pZCkhO1xuICAgICAgICBjb25zdCBmb2N1c0NsYXNzID1cbiAgICAgICAgICAodGhpcy50dXRvcmlhbFN0ZXAgPT09IDEgJiYgZG9jLmNhdGVnb3J5ID09PSAncHJpbWFyeScpIHx8XG4gICAgICAgICAgKHRoaXMudHV0b3JpYWxTdGVwID09PSAyICYmIGRvYy5pZCA9PT0gJ3cxLWNsaWNrLTEnKSB8fFxuICAgICAgICAgICh0aGlzLnR1dG9yaWFsU3RlcCA9PT0gMyAmJiAoZG9jLmNhdGVnb3J5ID09PSAnb3BlZF9hJyB8fCBkb2MuY2F0ZWdvcnkgPT09ICdvcGVkX2InKSlcbiAgICAgICAgICAgID8gJ3R1dG9yaWFsLWZvY3VzJ1xuICAgICAgICAgICAgOiAnJztcblxuICAgICAgICBjb25zdCBsZW5zQmxvY2sgPSB0aGlzLmxlbnNFbmFibGVkXG4gICAgICAgICAgPyBgPGRpdiBjbGFzcz1cImxlbnMtY2x1ZSAke2RvYy5jcmVkaWJpbGl0eUxldmVsfVwiPjxzdHJvbmc+TGVuczo8L3N0cm9uZz4gJHtkb2MuY3JlZGliaWxpdHlDbHVlfTwvZGl2PmBcbiAgICAgICAgICA6ICcnO1xuXG4gICAgICAgIGNvbnN0IGhpZ2hsaWdodEJsb2NrID0gdGhpcy5oaWdobGlnaHRlckVuYWJsZWRcbiAgICAgICAgICA/IGRvYy5jb25zZW5zdXNOb3RlXG4gICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiaGlnaGxpZ2h0LXBpbGwgY29uc2Vuc3VzXCI+JHtkb2MuY29uc2Vuc3VzTm90ZX08L2Rpdj5gXG4gICAgICAgICAgICA6IGRvYy5kaXZlcmdlbmNlTm90ZVxuICAgICAgICAgICAgICA/IGA8ZGl2IGNsYXNzPVwiaGlnaGxpZ2h0LXBpbGwgZGl2ZXJnZW5jZVwiPiR7ZG9jLmRpdmVyZ2VuY2VOb3RlfTwvZGl2PmBcbiAgICAgICAgICAgICAgOiBgPGRpdiBjbGFzcz1cImhpZ2hsaWdodC1waWxsXCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiNmZWUyZTI7Y29sb3I6IzdmMWQxZDtcIj5OTyBWRVJJRklFRCBDT05TRU5TVVM8L2Rpdj5gXG4gICAgICAgICAgOiAnJztcblxuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxhcnRpY2xlIGNsYXNzPVwiZG9jLWNhcmQgJHt0aGlzLmFjdGl2ZVRvb2wgPT09ICdzdGFtcCcgPyAnc3RhbXAtbW9kZScgOiAnJ30gJHtmb2N1c0NsYXNzfVwiIGRhdGEtY2FyZC1pZD1cIiR7ZG9jLmlkfVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImRvYy1jYXJkLXRvcFwiPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwic291cmNlLWJhZGdlIGNhdC0ke2RvYy5jYXRlZ29yeX1cIiBkYXRhLXRlcm0tY2F0PVwiJHtkb2MuY2F0ZWdvcnl9XCIgdGl0bGU9XCJDbGljayB0byBkZWZpbmUgJHtkb2MuY2F0ZWdvcnlMYWJlbH1cIj5cbiAgICAgICAgICAgICAgICAke2RvYy5jYXRlZ29yeUxhYmVsfSA/XG4gICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImRvYy1kYXRlXCI+JHtkb2MuZGF0ZX08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxoMyBjbGFzcz1cImRvYy1oZWFkbGluZVwiPiR7ZG9jLmhlYWRsaW5lfTwvaDM+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZG9jLW91dGxldFwiPiR7ZG9jLm91dGxldH08L2Rpdj5cbiAgICAgICAgICAgIDxwIGNsYXNzPVwiZG9jLWV4Y2VycHRcIj4ke2RvYy5leGNlcnB0fTwvcD5cbiAgICAgICAgICAgICR7bGVuc0Jsb2NrfVxuICAgICAgICAgICAgJHtoaWdobGlnaHRCbG9ja31cbiAgICAgICAgICAgICR7c3QucmVkRmxhZ2dlZCA/IGA8ZGl2IGNsYXNzPVwicmVkLWZsYWctc3RhbXAtbWFya1wiPlJFRCBGTEFHPC9kaXY+YCA6ICcnfVxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImRvYy1hY3Rpb25zXCI+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJjYXJkLWJ0biBidG4tZmlsZVwiIGRhdGEtYWN0LWZpbGU9XCIke2RvYy5pZH1cIj4rIEZpbGU8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNhcmQtYnRuIGJ0bi1mbGFnICR7c3QucmVkRmxhZ2dlZCA/ICdmbGFnZ2VkJyA6ICcnfVwiIGRhdGEtYWN0LWZsYWc9XCIke2RvYy5pZH1cIj5cbiAgICAgICAgICAgICAgICAke3N0LnJlZEZsYWdnZWQgPyAnRmxhZ2dlZCcgOiAnUmVkIEZsYWcnfVxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNhcmQtYnRuIGJ0bi10cmFzaFwiIGRhdGEtYWN0LWRpc2NhcmQ9XCIke2RvYy5pZH1cIj5EaXNjYXJkPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2FydGljbGU+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgY29uc3Qgc2xvdHNIdG1sID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogNSB9LCAoXywgaWR4KSA9PiB7XG4gICAgICBjb25zdCBkb2MgPSB0aGlzLmN1cnJlbnRXZWVrLmRvY3VtZW50cy5maW5kKChkKSA9PiB7XG4gICAgICAgIGNvbnN0IHN0ID0gdGhpcy5jYXJkU3RhdGVzLmdldChkLmlkKTtcbiAgICAgICAgcmV0dXJuIHN0Py5sb2NhdGlvbiA9PT0gJ2ZvbGRlcicgJiYgc3Quc2xvdEluZGV4ID09PSBpZHg7XG4gICAgICB9KTtcbiAgICAgIGlmICghZG9jKSB7XG4gICAgICAgIHJldHVybiBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImZvbGRlci1zbG90XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInNsb3QtZW1wdHktbGFiZWxcIj5TTE9UICR7aWR4ICsgMX0gXHUwMEI3IERyb3Agb3IgY2xpY2sgKyBGaWxlPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgfVxuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGRpdiBjbGFzcz1cImZvbGRlci1zbG90IGZpbGxlZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbG90LWNhcmQtaW5mb1wiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJzb3VyY2UtYmFkZ2UgY2F0LSR7ZG9jLmNhdGVnb3J5fVwiIGRhdGEtdGVybS1jYXQ9XCIke2RvYy5jYXRlZ29yeX1cIj4ke2RvYy5jYXRlZ29yeUxhYmVsfTwvc3Bhbj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzbG90LWNhcmQtaGVhZGxpbmVcIj4ke2RvYy5oZWFkbGluZX08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwic2xvdC1yZW1vdmUtYnRuXCIgZGF0YS1hY3QtcmV0dXJuPVwiJHtkb2MuaWR9XCIgdGl0bGU9XCJSZXR1cm4gdG8gZGVza1wiPlx1MjcxNTwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgfSkuam9pbignJyk7XG5cbiAgICBjb25zdCBoYXNMZW5zID0gdGhpcy5jdXJyZW50V2Vlay51bmxvY2tlZFRvb2xzLmluY2x1ZGVzKCdsZW5zJyk7XG4gICAgY29uc3QgaGFzSGlnaCA9IHRoaXMuY3VycmVudFdlZWsudW5sb2NrZWRUb29scy5pbmNsdWRlcygnaGlnaGxpZ2h0ZXInKTtcblxuICAgIHJldHVybiBgXG4gICAgICA8aGVhZGVyIGNsYXNzPVwiaHVkLWJhclwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWxlZnRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC13ZWVrLWJhZGdlXCI+JHt0aGlzLmN1cnJlbnRXZWVrLnRvcGljVGFnfTwvc3Bhbj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJodWQtdGl0bGVcIj4ke3RoaXMuY3VycmVudFdlZWsudGl0bGV9PC9oMj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1jZW50ZXJcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXRpbWVyICR7c2VjIDw9IDE1ID8gJ3VyZ2VudCcgOiAnJ31cIiBkYXRhLWh1ZC10aW1lcj4ke3RpbWVyU3RyfTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtdHJpYW5ndWxhdGlvbi1taW5pXCIgdGl0bGU9XCJUcmlhbmd1bGF0aW9uIENoZWNrbGlzdFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ0cmktcGlwICR7aGFzUHJpbWFyeSA/ICdmaWxsZWQnIDogJyd9XCI+UFJJTTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidHJpLXBpcCAke2hhc1dpcmUgPyAnZmlsbGVkJyA6ICcnfVwiPldJUkU8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRyaS1waXAgJHtoYXNFeHBlcnQgPyAnZmlsbGVkJyA6ICcnfVwiPkVYUFQ8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRyaS1waXAgJHtiYWxhbmNlZCA/ICdiYWxhbmNlZCcgOiBoYXNPcEVkQSA/ICdmaWxsZWQnIDogJyd9XCI+T1AtQTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidHJpLXBpcCAke2JhbGFuY2VkID8gJ2JhbGFuY2VkJyA6IGhhc09wRWRCID8gJ2ZpbGxlZCcgOiAnJ31cIj5PUC1CPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXJpZ2h0XCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImh1ZC1pY29uLWJ0blwiIGRhdGEtb3Blbi1nbG9zc2FyeSB0aXRsZT1cIkdsb3NzYXJ5IChHKVwiPj8gVGVybXM8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaHVkLWljb24tYnRuXCIgZGF0YS10b2dnbGUtbXV0ZSB0aXRsZT1cIk11dGUvVW5tdXRlIChNKVwiPiR7dGhpcy5hdWRpby5pc011dGVkKCkgPyAnTVVURUQnIDogJ1NPVU5EJ308L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXN1Ym1pdFwiIGRhdGEtc3VibWl0LWJyaWVmaW5nICR7Zm9sZGVyRG9jcy5sZW5ndGggPT09IDAgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgU3VibWl0ICgke2ZvbGRlckRvY3MubGVuZ3RofS81KVxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvaGVhZGVyPlxuXG4gICAgICAke3R1dG9yaWFsQmFubmVyfVxuXG4gICAgICA8bWFpbiBjbGFzcz1cImRlc2std29ya3NwYWNlXCI+XG4gICAgICAgIDxzZWN0aW9uIGNsYXNzPVwiZGVzay1pbmJveC1wYW5lbFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwYW5lbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGFuZWwtdGl0bGVcIj5JbmNvbWluZyBXaXJlIFN0YWNrICgke2Rlc2tEb2NzLmxlbmd0aH0pPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwYW5lbC1oaW50XCI+RHJhZyBjYXJkcyBvciB1c2UgYnV0dG9ucyBcdTAwQjcgQ2xpY2sgYmFkZ2VzIGZvciBkZWZpbml0aW9uczwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZHMtZ3JpZFwiPlxuICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgY2FyZHNIdG1sIHx8XG4gICAgICAgICAgICAgIGA8ZGl2IHN0eWxlPVwiY29sb3I6I2U1ZGZkMTtwYWRkaW5nOjI0cHg7dGV4dC1hbGlnbjpjZW50ZXI7Z3JpZC1jb2x1bW46MS8tMTtcIj5BbGwgZG9jdW1lbnRzIHNvcnRlZCEgUmV2aWV3IHlvdXIgQnJpZWZpbmcgRm9sZGVyIGFuZCBjbGljayA8c3Ryb25nPlN1Ym1pdDwvc3Ryb25nPi48L2Rpdj5gXG4gICAgICAgICAgICB9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvc2VjdGlvbj5cblxuICAgICAgICA8YXNpZGUgY2xhc3M9XCJkZXNrLXJpZ2h0LWNvbFwiPlxuICAgICAgICAgIDxzZWN0aW9uIGNsYXNzPVwiYnJpZWZpbmctZm9sZGVyICR7dGhpcy50dXRvcmlhbFN0ZXAgPT09IDEgPyAndHV0b3JpYWwtZm9jdXMnIDogJyd9XCIgZGF0YS1kcm9wLWZvbGRlcj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJmb2xkZXItaGVhZGVyXCI+XG4gICAgICAgICAgICAgIDxoMyBjbGFzcz1cImZvbGRlci10aXRsZVwiPldlZWtseSBCcmllZmluZyBGb2xkZXI8L2gzPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImZvbGRlci1jb3VudFwiPiR7Zm9sZGVyRG9jcy5sZW5ndGh9IC8gNTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZvbGRlci1zbG90c1wiPiR7c2xvdHNIdG1sfTwvZGl2PlxuICAgICAgICAgIDwvc2VjdGlvbj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0b29scy1kaXNjYXJkLXJvd1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImVkaXRvcmlhbC10b29scy10cmF5XCI+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJ0b29sLWJ0biAke3RoaXMuYWN0aXZlVG9vbCA9PT0gJ3N0YW1wJyA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS10b29sPVwic3RhbXBcIiB0aXRsZT1cIlN0YW1wIHN1c3BpY2lvdXMgY2xpY2tiYWl0ICgxKVwiPlxuICAgICAgICAgICAgICAgIDxpbWcgc3JjPVwiYXNzZXRzL3Nwcml0ZXMvcmVkX2ZsYWdfc3RhbXAucG5nXCIgYWx0PVwiUmVkIEZsYWcgU3RhbXBcIiAvPlxuICAgICAgICAgICAgICAgIDxzcGFuPlN0YW1wPC9zcGFuPlxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInRvb2wtYnRuICR7dGhpcy5sZW5zRW5hYmxlZCA/ICdhY3RpdmUnIDogJyd9ICR7aGFzTGVucyA/ICcnIDogJ2xvY2tlZCd9XCIgZGF0YS10b29sPVwibGVuc1wiIHRpdGxlPVwiQ3JlZGliaWxpdHkgTGVucyAoMilcIj5cbiAgICAgICAgICAgICAgICA8aW1nIHNyYz1cImFzc2V0cy9zcHJpdGVzL3Rvb2xfbGVucy5wbmdcIiBhbHQ9XCJDcmVkaWJpbGl0eSBMZW5zXCIgLz5cbiAgICAgICAgICAgICAgICA8c3Bhbj4ke2hhc0xlbnMgPyAnTGVucycgOiAnV2sgMid9PC9zcGFuPlxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInRvb2wtYnRuICR7dGhpcy5oaWdobGlnaHRlckVuYWJsZWQgPyAnYWN0aXZlJyA6ICcnfSAke2hhc0hpZ2ggPyAnJyA6ICdsb2NrZWQnfVwiIGRhdGEtdG9vbD1cImhpZ2hsaWdodGVyXCIgdGl0bGU9XCJDb25zZW5zdXMgSGlnaGxpZ2h0ZXIgKDMpXCI+XG4gICAgICAgICAgICAgICAgPGltZyBzcmM9XCJhc3NldHMvc3ByaXRlcy90b29sX2hpZ2hsaWdodGVyLnBuZ1wiIGFsdD1cIkNvbnNlbnN1cyBIaWdobGlnaHRlclwiIC8+XG4gICAgICAgICAgICAgICAgPHNwYW4+JHtoYXNIaWdoID8gJ0NvbnNlbnN1cycgOiAnV2sgMyd9PC9zcGFuPlxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiZGlzY2FyZC10cmF5XCIgZGF0YS1kcm9wLWRpc2NhcmQgZGF0YS1vcGVuLWRpc2NhcmQgdGl0bGU9XCJEcm9wIGNsaWNrYmFpdCBoZXJlIG9yIGNsaWNrIHRvIGluc3BlY3QgZGlzY2FyZGVkIGl0ZW1zXCI+XG4gICAgICAgICAgICAgIDxzcGFuPkRJU0NBUkQgVFJBWTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHN0cm9uZyBzdHlsZT1cImZvbnQtc2l6ZToxNHB4O21hcmdpbi10b3A6MnB4O1wiPiR7ZGlzY2FyZENvdW50fSBGaWx0ZXJlZDwvc3Ryb25nPlxuICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvYXNpZGU+XG4gICAgICA8L21haW4+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVHV0b3JpYWxCYW5uZXJIdG1sKCk6IHN0cmluZyB7XG4gICAgaWYgKHRoaXMudHV0b3JpYWxTdGVwID09PSAwKSByZXR1cm4gJyc7XG4gICAgY29uc3Qgc3RlcHM6IFJlY29yZDxudW1iZXIsIHsgdGFnOiBzdHJpbmc7IHRleHQ6IHN0cmluZyB9PiA9IHtcbiAgICAgIDE6IHtcbiAgICAgICAgdGFnOiAnU1RFUCAxIE9GIDMgXHUwMEI3IFBSSU1BUlkgU09VUkNFJyxcbiAgICAgICAgdGV4dDogJ1N0YXJ0IHdpdGggcmF3IGZhY3RzISBDbGljayBcIisgRmlsZVwiIChvciBkcmFnKSB0aGUgaGlnaGxpZ2h0ZWQgUHJpbWFyeSBTb3VyY2UgKFwiTWV0cm8gVHJhbnNpdCBBdXRob3JpdHkgRlkyNiBDYXBpdGFsIEJ1ZGdldFwiKSBpbnRvIHlvdXIgQnJpZWZpbmcgRm9sZGVyLicsXG4gICAgICB9LFxuICAgICAgMjoge1xuICAgICAgICB0YWc6ICdTVEVQIDIgT0YgMyBcdTAwQjcgUkVEIEZMQUcgQ0xJQ0tCQUlUJyxcbiAgICAgICAgdGV4dDogJ1Nwb3QgdGhlIHBhbmljIGhlYWRsaW5lIChcIlNIT0NLSU5HIExFQUsuLi5cIikuIENsaWNrIFwiUmVkIEZsYWdcIiB0byB3YXJuIHJlYWRlcnMsIHRoZW4gY2xpY2sgXCJEaXNjYXJkXCIgKG9yIGRyYWcgaXQgdG8gdGhlIERpc2NhcmQgVHJheSkgdG8ga2VlcCBpdCBvdXQgb2YgeW91ciBmb2xkZXIuJyxcbiAgICAgIH0sXG4gICAgICAzOiB7XG4gICAgICAgIHRhZzogJ1NURVAgMyBPRiAzIFx1MDBCNyBJTlRFTExFQ1RVQUwgQkFMQU5DRScsXG4gICAgICAgIHRleHQ6ICdGYWlyIGJyaWVmaW5ncyBzaG93IGhvdyByZWFzb25hYmxlIHBlb3BsZSB3ZWlnaCB0cmFkZS1vZmZzLiBGaWxlIEJPVEggaGlnaGxpZ2h0ZWQgT3AtRWQgY2FyZHMgKFZpZXcgQSAmIFZpZXcgQikgdG8gZWFybiBJbnRlbGxlY3R1YWwgQmFsYW5jZSEnLFxuICAgICAgfSxcbiAgICB9O1xuICAgIGNvbnN0IGluZm8gPSBzdGVwc1t0aGlzLnR1dG9yaWFsU3RlcF07XG4gICAgaWYgKCFpbmZvKSByZXR1cm4gJyc7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJ0dXRvcmlhbC1iYW5uZXJcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInR1dG9yaWFsLXRleHRcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInR1dG9yaWFsLXN0ZXAtdGFnXCI+JHtpbmZvLnRhZ308L3NwYW4+XG4gICAgICAgICAgJHtpbmZvLnRleHR9XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8YnV0dG9uIGNsYXNzPVwidHV0b3JpYWwtc2tpcC1idG5cIiBkYXRhLXNraXAtdHV0b3JpYWw+U2tpcCBHdWlkZTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTW9kYWxIdG1sKG1vZGFsOiBBY3RpdmVNb2RhbCk6IHN0cmluZyB7XG4gICAgaWYgKG1vZGFsLmtpbmQgPT09ICdnbG9zc2FyeScpIHtcbiAgICAgIGNvbnN0IGl0ZW1zID0gR0xPU1NBUllfVEVSTVMubWFwKFxuICAgICAgICAodCkgPT4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJnbG9zc2FyeS1pdGVtXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZ2xvc3NhcnktdGVybS1oZWFkXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZ2xvc3NhcnktZG90XCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiR7dC5jb2xvcn07XCI+PC9zcGFuPlxuICAgICAgICAgICAgICA8c3Bhbj4ke3QudGVybX08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTIuNXB4O2xpbmUtaGVpZ2h0OjEuNDtjb2xvcjojMmYzODQ2O1wiPiR7dC5wbGFpbkV4cGxhbmF0aW9ufTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LXRpcFwiPlJlYWwtbGlmZSB0aXA6ICR7dC5yZWFsTGlmZVRpcH08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgYFxuICAgICAgKS5qb2luKCcnKTtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiIGRhdGEtbW9kYWwtYmFja2Ryb3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFkZ2VcIj4ke21vZGFsLmJhZGdlID8/ICdHTE9TU0FSWSd9PC9kaXY+XG4gICAgICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj4ke21vZGFsLnRpdGxlfTwvaDI+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGRhdGEtY2xvc2UtbW9kYWw+Q2xvc2U8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImdsb3NzYXJ5LWdyaWRcIj4ke2l0ZW1zfTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cInRleHQtYWxpZ246cmlnaHQ7XCI+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtY2xvc2UtbW9kYWw+QmFjayB0byBEZXNrPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIGlmIChtb2RhbC5raW5kID09PSAnZGlzY2FyZF9yZXZpZXcnKSB7XG4gICAgICBjb25zdCBkaXNjYXJkZWQgPSB0aGlzLmN1cnJlbnRXZWVrLmRvY3VtZW50cy5maWx0ZXIoXG4gICAgICAgIChkKSA9PiB0aGlzLmNhcmRTdGF0ZXMuZ2V0KGQuaWQpPy5sb2NhdGlvbiA9PT0gJ2Rpc2NhcmQnXG4gICAgICApO1xuICAgICAgY29uc3Qgcm93cyA9XG4gICAgICAgIGRpc2NhcmRlZC5sZW5ndGggPT09IDBcbiAgICAgICAgICA/IGA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj5ObyBkb2N1bWVudHMgZGlzY2FyZGVkIHlldC4gRHJhZyBvciBjbGljayBEaXNjYXJkIG9uIHNlbnNhdGlvbmFsIGNsaWNrYmFpdCB0byBmaWx0ZXIgaXQgb3V0LjwvcD5gXG4gICAgICAgICAgOiBkaXNjYXJkZWRcbiAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAoZCkgPT4gYFxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmV2aWV3LXJvdyAke2QuaXNDbGlja2JhaXQgPyAnZ29vZCcgOiAnd2Fybid9XCIgc3R5bGU9XCJkaXNwbGF5OmZsZXg7YWxpZ24taXRlbXM6Y2VudGVyO2p1c3RpZnktY29udGVudDpzcGFjZS1iZXR3ZWVuO2dhcDoxMHB4O1wiPlxuICAgICAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgICAgICA8c3Ryb25nPiR7ZC5oZWFkbGluZX08L3N0cm9uZz5cbiAgICAgICAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTEuNXB4O2NvbG9yOiM0YjU1NjM7XCI+JHtkLm91dGxldH0gXHUwMEI3ICR7ZC5jYXRlZ29yeUxhYmVsfTwvZGl2PlxuICAgICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgc3R5bGU9XCJtaW4taGVpZ2h0OjM2cHg7cGFkZGluZzo0cHggMTBweDtcIiBkYXRhLXJlc3RvcmUtY2FyZD1cIiR7ZC5pZH1cIj5SZXN0b3JlPC9idXR0b24+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgYFxuICAgICAgICAgICAgICApXG4gICAgICAgICAgICAgIC5qb2luKCcnKTtcbiAgICAgIHJldHVybiBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiIGRhdGEtbW9kYWwtYmFja2Ryb3A+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFkZ2VcIj4ke21vZGFsLmJhZGdlID8/ICdESVNDQVJEIFRSQVknfTwvZGl2PlxuICAgICAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHttb2RhbC50aXRsZX08L2gyPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1zZWNvbmRhcnlcIiBkYXRhLWNsb3NlLW1vZGFsPkNsb3NlPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZXZpZXctbGlzdFwiPiR7cm93c308L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYmFja2Ryb3BcIiBkYXRhLW1vZGFsLWJhY2tkcm9wPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgICR7bW9kYWwuYmFkZ2UgPyBgPGRpdiBjbGFzcz1cIm1vZGFsLWJhZGdlXCI+JHttb2RhbC5iYWRnZX08L2Rpdj5gIDogJyd9XG4gICAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHttb2RhbC50aXRsZX08L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAke21vZGFsLnRvb2xJY29uID8gYDxpbWcgY2xhc3M9XCJtb2RhbC10b29sLXByZXZpZXdcIiBzcmM9XCIke21vZGFsLnRvb2xJY29ufVwiIGFsdD1cIlwiIC8+YCA6ICcnfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICR7bW9kYWwuYm9keSA/IGA8cCBjbGFzcz1cIm1vZGFsLWJvZHlcIj4ke21vZGFsLmJvZHl9PC9wPmAgOiAnJ31cbiAgICAgICAgICAke21vZGFsLnRpcCA/IGA8ZGl2IGNsYXNzPVwibW9kYWwtdGlwLWJveFwiPiR7bW9kYWwudGlwfTwvZGl2PmAgOiAnJ31cbiAgICAgICAgICA8ZGl2IHN0eWxlPVwidGV4dC1hbGlnbjpyaWdodDtcIj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtY2xvc2UtbW9kYWw+R290IEl0IFx1MjE5MjwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclJldmlld01vZGFsSHRtbChyZXM6IFdlZWtSZXN1bHQpOiBzdHJpbmcge1xuICAgIGNvbnN0IGFsbEJhZGdlczogQmFkZ2VJZFtdID0gWydjbGFyaXR5JywgJ2JhbGFuY2UnLCAnZmFjdGNoZWNrZXInXTtcbiAgICBjb25zdCBiYWRnZXNIdG1sID0gYWxsQmFkZ2VzXG4gICAgICAubWFwKChpZCkgPT4ge1xuICAgICAgICBjb25zdCBlYXJuZWQgPSByZXMuYmFkZ2VzRWFybmVkLmluY2x1ZGVzKGlkKTtcbiAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZWFybmVkLWJhZGdlLWNhcmQgJHtlYXJuZWQgPyAnJyA6ICd1bmVhcm5lZCd9XCI+XG4gICAgICAgICAgICA8aW1nIHNyYz1cIiR7QkFER0VfTUVUQVtpZF0uaWNvbn1cIiBhbHQ9XCIke0JBREdFX01FVEFbaWRdLm5hbWV9XCIgLz5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxzdHJvbmcgc3R5bGU9XCJkaXNwbGF5OmJsb2NrO2ZvbnQtc2l6ZToxM3B4O1wiPiR7QkFER0VfTUVUQVtpZF0ubmFtZX08L3N0cm9uZz5cbiAgICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJmb250LXNpemU6MTFweDtjb2xvcjojNGI1NTYzO1wiPiR7ZWFybmVkID8gJ0Vhcm5lZCEnIDogJ1RyeSBuZXh0IHJ1bid9PC9zcGFuPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGA7XG4gICAgICB9KVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgY29uc3QgZmVlZGJhY2tSb3dzID0gcmVzLmZlZWRiYWNrSXRlbXNcbiAgICAgIC5zbGljZSgwLCA2KVxuICAgICAgLm1hcChcbiAgICAgICAgKGYpID0+IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmV2aWV3LXJvdyAke2Yub3V0Y29tZX1cIj5cbiAgICAgICAgICAgIDxzdHJvbmc+WyR7Zi5jYXRlZ29yeUxhYmVsfV08L3N0cm9uZz4gJHtmLmhlYWRsaW5lfVxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMS41cHg7Y29sb3I6IzM3NDE1MTttYXJnaW4tdG9wOjJweDtcIj4ke2YuZGV0YWlsfTwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG5cbiAgICBjb25zdCBoYXNOZXh0ID0gdGhpcy5jdXJyZW50V2Vlay53ZWVrTnVtYmVyIDwgV0VFS1MubGVuZ3RoO1xuXG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1iYWRnZVwiPiR7cmVzLnRyaWFuZ3VsYXRlZCA/ICdUUklBTkdVTEFURUQgQlJJRUZJTkchJyA6IGBXRUVLICR7cmVzLndlZWtOdW1iZXJ9IFJFVklFV2B9PC9kaXY+XG4gICAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHt0aGlzLmN1cnJlbnRXZWVrLnRpdGxlfSBcdTIwMTQgRWRpdGlvbiBQdWJsaXNoZWQ8L2gyPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwidGV4dC1hbGlnbjpyaWdodDtcIj5cbiAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtZmFtaWx5OkVkaXRvcmlhbE1vbm8sbW9ub3NwYWNlO2ZvbnQtc2l6ZToxMXB4O2NvbG9yOiM1YjY0NzI7XCI+U0NPUkU8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtZmFtaWx5OkVkaXRvcmlhbE1vbm8sbW9ub3NwYWNlO2ZvbnQtc2l6ZToyMnB4O2NvbG9yOiMxYjMwNDk7XCI+JHtyZXMudG90YWxTY29yZX08L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInJldmlldy1zY29yZXMtZ3JpZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNjb3JlLXRpbGVcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNjb3JlLXRpbGUtbGFiZWxcIj5DbGFyaXR5PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzY29yZS10aWxlLXZhbFwiPiR7cmVzLmNsYXJpdHlTY29yZX0lPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzY29yZS10aWxlXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzY29yZS10aWxlLWxhYmVsXCI+SW50ZWwuIEJhbGFuY2U8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNjb3JlLXRpbGUtdmFsXCI+JHtyZXMuYmFsYW5jZVNjb3JlfSU8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNjb3JlLXRpbGVcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNjb3JlLXRpbGUtbGFiZWxcIj5DbGlja2JhaXQgRmlsdGVyZWQ8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNjb3JlLXRpbGUtdmFsXCI+JHtyZXMuY2xpY2tiYWl0RmlsdGVyZWR9LyR7cmVzLnRvdGFsQ2xpY2tiYWl0fTwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiYmFkZ2VzLWVhcm5lZC1yb3dcIj4ke2JhZGdlc0h0bWx9PC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3ludGhlc2lzLWJveFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN5bnRoZXNpcy1jb2wgY29uc2Vuc3VzXCI+XG4gICAgICAgICAgICAgIDxzdHJvbmc+Q09OU0VOU1VTIFx1MDBCNyBTSEFSRUQgRkFDVFM8L3N0cm9uZz5cbiAgICAgICAgICAgICAgJHt0aGlzLmN1cnJlbnRXZWVrLmNvbnNlbnN1c1N1bW1hcnl9XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzeW50aGVzaXMtY29sIGRpdmVyZ2VuY2VcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZz5ESVZFUkdFTkNFIFx1MDBCNyBQRVJTUEVDVElWRVM8L3N0cm9uZz5cbiAgICAgICAgICAgICAgJHt0aGlzLmN1cnJlbnRXZWVrLmRpdmVyZ2VuY2VTdW1tYXJ5fVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmV2aWV3LWxpc3RcIj4ke2ZlZWRiYWNrUm93c308L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXNlY29uZGFyeVwiIGRhdGEtcmV0cnktd2Vlaz5SZXRyeSBXZWVrPC9idXR0b24+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4O2dhcDo4cHg7ZmxleC13cmFwOndyYXA7XCI+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tc2Vjb25kYXJ5XCIgZGF0YS1iYWNrLXRpdGxlPk1haW4gRGVzazwvYnV0dG9uPlxuICAgICAgICAgICAgICAke1xuICAgICAgICAgICAgICAgIGhhc05leHRcbiAgICAgICAgICAgICAgICAgID8gYDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeVwiIGRhdGEtbmV4dC13ZWVrPk5leHQ6IFdlZWsgJHt0aGlzLmN1cnJlbnRXZWVrLndlZWtOdW1iZXIgKyAxfSBcdTIxOTI8L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgICA6IGA8YnV0dG9uIGNsYXNzPVwiYnRuLXByaW1hcnlcIiBkYXRhLWJhY2stdGl0bGU+RmluaXNoIFNlYXNvbiBcdTI3MTM8L2J1dHRvbj5gXG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHdpcmVUaXRsZUV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmFwcEVsLnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KCdbZGF0YS1zdGFydC1idG5dJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zdGFydFdlZWsodGhpcy5zZWxlY3RlZFdlZWtOdW0pO1xuICAgIH0pO1xuICAgIHRoaXMuYXBwRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJ1tkYXRhLXNlbGVjdC13ZWVrXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCB3ayA9IE51bWJlcihidG4uZGF0YXNldC5zZWxlY3RXZWVrKTtcbiAgICAgICAgaWYgKHdrIDw9IHRoaXMucHJvZmlsZS5oaWdoZXN0V2Vla1VubG9ja2VkKSB7XG4gICAgICAgICAgdGhpcy5zZWxlY3RlZFdlZWtOdW0gPSB3aztcbiAgICAgICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdwaWNrdXAnLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcbiAgICB0aGlzLmFwcEVsXG4gICAgICAucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJ1tkYXRhLW9wZW4tZ2xvc3NhcnktdGl0bGVdJylcbiAgICAgID8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICAgIHRoaXMuc3RhcnRXZWVrKHRoaXMuc2VsZWN0ZWRXZWVrTnVtKTtcbiAgICAgICAgdGhpcy5vcGVuR2xvc3NhcnkoKTtcbiAgICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB3aXJlRGVza0V2ZW50cygpOiB2b2lkIHtcbiAgICAvLyBDYXJkIGJ1dHRvbnMgJiBkcmFnLWFuZC1kcm9wXG4gICAgdGhpcy5hcHBFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignW2RhdGEtY2FyZC1pZF0nKS5mb3JFYWNoKChjYXJkRWwpID0+IHtcbiAgICAgIGNvbnN0IGlkID0gY2FyZEVsLmRhdGFzZXQuY2FyZElkITtcbiAgICAgIGNhcmRFbC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLmFjdGl2ZVRvb2wgPT09ICdzdGFtcCcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy50b2dnbGVSZWRGbGFnKGlkLCBlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc3RhcnRDYXJkRHJhZyhlLCBpZCwgY2FyZEVsKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5hcHBFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignW2RhdGEtYWN0LWZpbGVdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgICB0aGlzLmZpbGVDYXJkKGJ0bi5kYXRhc2V0LmFjdEZpbGUhLCBlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYXBwRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJ1tkYXRhLWFjdC1mbGFnXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgdGhpcy50b2dnbGVSZWRGbGFnKGJ0bi5kYXRhc2V0LmFjdEZsYWchLCBlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYXBwRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJ1tkYXRhLWFjdC1kaXNjYXJkXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgdGhpcy5kaXNjYXJkQ2FyZChidG4uZGF0YXNldC5hY3REaXNjYXJkISwgZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmFwcEVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCdbZGF0YS1hY3QtcmV0dXJuXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5yZXR1cm5DYXJkVG9EZXNrKGJ0bi5kYXRhc2V0LmFjdFJldHVybiEpKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYXBwRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJ1tkYXRhLXRlcm0tY2F0XScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgICAgdGhpcy5vcGVuVGVybVBvcHVwKGJ0bi5kYXRhc2V0LnRlcm1DYXQgYXMgRG9jdW1lbnRDYXJkWydjYXRlZ29yeSddKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5hcHBFbC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignW2RhdGEtdG9vbF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMudG9nZ2xlVG9vbChidG4uZGF0YXNldC50b29sIGFzIFRvb2xJZCkpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5hcHBFbC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignW2RhdGEtb3Blbi1nbG9zc2FyeV0nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm9wZW5HbG9zc2FyeSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5hcHBFbC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignW2RhdGEtdG9nZ2xlLW11dGVdJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5hcHBFbC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignW2RhdGEtc3VibWl0LWJyaWVmaW5nXScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc3VibWl0QnJpZWZpbmcoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYXBwRWwucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJ1tkYXRhLW9wZW4tZGlzY2FyZF0nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm9wZW5EaXNjYXJkUmVjb3ZlcnkoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYXBwRWwucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJ1tkYXRhLXNraXAtdHV0b3JpYWxdJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy50dXRvcmlhbFN0ZXAgPSAwO1xuICAgICAgdGhpcy5wcm9maWxlLnR1dG9yaWFsQ29tcGxldGVkID0gdHJ1ZTtcbiAgICAgIHZvaWQgc2F2ZVByb2ZpbGUodGhpcy5wcm9maWxlKTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmFwcEVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCdbZGF0YS1jbG9zZS1tb2RhbF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hY3RpdmVNb2RhbCA9IG51bGw7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYXBwRWwucXVlcnlTZWxlY3RvckFsbDxIVE1MRWxlbWVudD4oJ1tkYXRhLXJlc3RvcmUtY2FyZF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5yZXR1cm5DYXJkVG9EZXNrKGJ0bi5kYXRhc2V0LnJlc3RvcmVDYXJkISk7XG4gICAgICAgIHRoaXMuYWN0aXZlTW9kYWwgPSBudWxsO1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHdpcmVSZXZpZXdFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5hcHBFbC5xdWVyeVNlbGVjdG9yPEhUTUxFbGVtZW50PignW2RhdGEtcmV0cnktd2Vla10nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0V2Vlayh0aGlzLmN1cnJlbnRXZWVrLndlZWtOdW1iZXIpO1xuICAgIH0pO1xuICAgIHRoaXMuYXBwRWwucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oJ1tkYXRhLW5leHQtd2Vla10nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0V2Vlayh0aGlzLmN1cnJlbnRXZWVrLndlZWtOdW1iZXIgKyAxKTtcbiAgICB9KTtcbiAgICB0aGlzLmFwcEVsLnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEVsZW1lbnQ+KCdbZGF0YS1iYWNrLXRpdGxlXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGxldCBmb2xkZXJDb3VudCA9IDA7XG4gICAgbGV0IGRpc2NhcmRDb3VudCA9IDA7XG4gICAgbGV0IHJlZEZsYWdnZWRDb3VudCA9IDA7XG4gICAgZm9yIChjb25zdCBzdCBvZiB0aGlzLmNhcmRTdGF0ZXMudmFsdWVzKCkpIHtcbiAgICAgIGlmIChzdC5sb2NhdGlvbiA9PT0gJ2ZvbGRlcicpIGZvbGRlckNvdW50Kys7XG4gICAgICBpZiAoc3QubG9jYXRpb24gPT09ICdkaXNjYXJkJykgZGlzY2FyZENvdW50Kys7XG4gICAgICBpZiAoc3QucmVkRmxhZ2dlZCkgcmVkRmxhZ2dlZENvdW50Kys7XG4gICAgfVxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgd2Vla051bWJlcjogdGhpcy5jdXJyZW50V2Vlay53ZWVrTnVtYmVyLFxuICAgICAgc2NvcmU6IHRoaXMuc2Vzc2lvblNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICB0aW1lUmVtYWluaW5nOiBNYXRoLnJvdW5kKHRoaXMudGltZVJlbWFpbmluZyAqIDEwKSAvIDEwLFxuICAgICAgZm9sZGVyQ291bnQsXG4gICAgICBkaXNjYXJkQ291bnQsXG4gICAgICByZWRGbGFnZ2VkQ291bnQsXG4gICAgICBhY3RpdmVUb29sOiB0aGlzLmFjdGl2ZVRvb2wsXG4gICAgICB0dXRvcmlhbFN0ZXA6IHRoaXMudHV0b3JpYWxTdGVwLFxuICAgICAgcGF1c2VkOiB0aGlzLnBhdXNlZCxcbiAgICAgIGJhZGdlczogWy4uLnRoaXMucHJvZmlsZS5iYWRnZXNdLFxuICAgICAgcGxheWVyOiB7IHg6IDAsIHk6IDAsIHJvbGU6ICdOZXdzIEN1cmF0b3InIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgY29uc3QgaGFuZGxlOiBHYW1lSGFuZGxlID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRTbmFwc2hvdCgpO1xuICAgICAgfSxcbiAgICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmNlaWwoc2Vjb25kcyAvICgxIC8gNjApKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgICBzZWxmLmRlc2tDYW52YXMucmVuZGVyKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRXZWVrKHdlZWtOdW0/OiBudW1iZXIpIHtcbiAgICAgICAgc2VsZi5zdGFydFdlZWsod2Vla051bSk7XG4gICAgICB9LFxuICAgICAgc3VibWl0QnJpZWZpbmcoKSB7XG4gICAgICAgIHNlbGYuc3VibWl0QnJpZWZpbmcoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHRoaXMucmFmSWQpO1xuICAgIHRoaXMudW5zdWJBdXRvU2F2ZT8uKCk7XG4gICAgdGhpcy5kZXNrQ2FudmFzLmRpc3Bvc2UoKTtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuXG5jb25zdCBjYW52YXNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkZXNrLWNhbnZhcycpIGFzIEhUTUxDYW52YXNFbGVtZW50IHwgbnVsbDtcbmNvbnN0IGFwcEVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FwcCcpO1xuaWYgKGNhbnZhc0VsICYmIGFwcEVsKSB7XG4gIGNvbnN0IGdhbWUgPSBuZXcgU2lnbmFsQnJpZWZpbmdHYW1lKGNhbnZhc0VsLCBhcHBFbCk7XG4gIHZvaWQgZ2FtZS5pbml0KCk7XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOztBQUFBLFdBQVMsdUJBQXVCLE1BQU07QUFBRSxRQUFJLFNBQVMsUUFBUTtBQUFFLFlBQU0sSUFBSSxlQUFlLDJEQUEyRDtBQUFBLElBQUc7QUFBRSxXQUFPO0FBQUEsRUFBTTtBQUVySyxXQUFTLGVBQWUsVUFBVSxZQUFZO0FBQUUsYUFBUyxZQUFZLE9BQU8sT0FBTyxXQUFXLFNBQVM7QUFBRyxhQUFTLFVBQVUsY0FBYztBQUFVLGFBQVMsWUFBWTtBQUFBLEVBQVk7QUFZdEwsTUFBSSxVQUFVO0FBQUEsSUFDWixXQUFXO0FBQUEsSUFDWCxTQUFTO0FBQUEsSUFDVCxnQkFBZ0I7QUFBQSxJQUNoQixPQUFPO0FBQUEsTUFDTCxZQUFZO0FBQUEsSUFDZDtBQUFBLEVBQ0Y7QUFQQSxNQVFJLFlBQVk7QUFBQSxJQUNkLFVBQVU7QUFBQSxJQUNWLFdBQVc7QUFBQSxJQUNYLE9BQU87QUFBQSxFQUNUO0FBWkEsTUFhSTtBQWJKLE1BY0k7QUFkSixNQWVJO0FBZkosTUFnQkksVUFBVTtBQWhCZCxNQWlCSSxXQUFXLElBQUk7QUFqQm5CLE1Ba0JJLE9BQU8sS0FBSyxLQUFLO0FBbEJyQixNQW1CSSxXQUFXLE9BQU87QUFuQnRCLE1Bb0JJLFFBQVE7QUFwQlosTUFxQkksUUFBUSxLQUFLO0FBckJqQixNQXNCSSxPQUFPLEtBQUs7QUF0QmhCLE1BdUJJLE9BQU8sS0FBSztBQXZCaEIsTUF3QkksWUFBWSxTQUFTQSxXQUFVLE9BQU87QUFDeEMsV0FBTyxPQUFPLFVBQVU7QUFBQSxFQUMxQjtBQTFCQSxNQTJCSSxjQUFjLFNBQVNDLGFBQVksT0FBTztBQUM1QyxXQUFPLE9BQU8sVUFBVTtBQUFBLEVBQzFCO0FBN0JBLE1BOEJJLFlBQVksU0FBU0MsV0FBVSxPQUFPO0FBQ3hDLFdBQU8sT0FBTyxVQUFVO0FBQUEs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QSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixrQkFDRTtBQUFBLE1BQ0YsYUFDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLElBQ1Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixrQkFDRTtBQUFBLE1BQ0YsYUFDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLElBQ1Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixrQkFDRTtBQUFBLE1BQ0YsYUFDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLElBQ1Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixrQkFDRTtBQUFBLE1BQ0YsYUFDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLElBQ1Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixrQkFDRTtBQUFBLE1BQ0YsYUFDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLElBQ1Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixrQkFDRTtBQUFBLE1BQ0YsYUFDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLElBQ1Q7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixrQkFDRTtBQUFBLE1BQ0YsYUFDRTtBQUFBLE1BQ0YsT0FBTztBQUFBLElBQ1Q7QUFBQSxFQUNGO0FBRU8sV0FBUyxnQkFBZ0IsSUFBc0M7QUFDcEUsV0FBTyxlQUFlLEtBQUssQ0FBQyxTQUFTLEtBQUssT0FBTyxFQUFFO0FBQUEsRUFDckQ7OztBQ3JGTyxNQUFNLFFBQXNCO0FBQUEsSUFDakM7QUFBQSxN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Q0EsaUJBQWlCO0FBQ2YsZUFBSyxlQUFlO0FBQUEsUUFDdEI7QUFBQSxNQUNGO0FBQ0EsYUFBTyxPQUFPO0FBQUEsSUFDaEI7QUFBQSxJQUVPLFVBQWdCO0FBQ3JCLDJCQUFxQixLQUFLLEtBQUs7QUFDL0IsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxXQUFXLFFBQVE7QUFDeEIsV0FBSyxNQUFNLFFBQVE7QUFBQSxJQUNyQjtBQUFBLEVBQ0Y7QUFFQSxNQUFNLFdBQVcsU0FBUyxlQUFlLGFBQWE7QUFDdEQsTUFBTSxRQUFRLFNBQVMsZUFBZSxLQUFLO0FBQzNDLE1BQUksWUFBWSxPQUFPO0FBQ3JCLFVBQU0sT0FBTyxJQUFJLG1CQUFtQixVQUFVLEtBQUs7QUFDbkQsU0FBSyxLQUFLLEtBQUs7QUFBQSxFQUNqQjsiLAogICJuYW1lcyI6IFsiX2lzU3RyaW5nIiwgIl9pc0Z1bmN0aW9uIiwgIl9pc051bWJlciIsICJfaXNVbmRlZmluZWQiLCAiX2lzT2JqZWN0IiwgIl9pc05vdEZhbHNlIiwgIl93aW5kb3dFeGlzdHMiLCAiX2lzRnVuY09yU3RyaW5nIiwgIl9pbnN0YWxsIiwgIl9taXNzaW5nUGx1Z2luIiwgIl93YXJuIiwgIl9hZGRHbG9iYWwiLCAiX2VtcHR5RnVuYyIsICJfaGFybmVzcyIsICJfZ2V0Q2FjaGUiLCAiX2dldFByb3BlcnR5IiwgIl9mb3JFYWNoTmFtZSIsICJfcm91bmQiLCAiX3JvdW5kUHJlY2lzZSIsICJfcGFyc2VSZWxhdGl2ZSIsICJfYXJyYXlDb250YWluc0FueSIsICJfbGF6eVJlbmRlciIsICJfaXNSZXZlcnRXb3J0aHkiLCAiX2xhenlTYWZlUmVuZGVyIiwgIl9udW1lcmljSWZQb3NzaWJsZSIsICJfcGFzc1Rocm91Z2giLCAiX3NldERlZmF1bHRzIiwgImRlZmF1bHRzIiwgIl9zZXRLZXlmcmFtZURlZmF1bHRzIiwgIl9tZXJnZSIsICJfbWVyZ2VEZWVwIiwgIl9jb3B5RXhjbHVkaW5nIiwgIl9pbmhlcml0RGVmYXVsdHMiLCAiX2FycmF5c01hdGNoIiwgIl9hZGRMaW5rZWRMaXN0SXRlbSIsICJfcmVtb3ZlTGlua2VkTGlzdEl0ZW0iLCAiX3JlbW92ZUZyb21QYXJlbnQiLCAiX3VuY2FjaGUiLCAiX3JlY2FjaGVBbmNlc3RvcnMiLCAiX3Jld2luZFN0YXJ0QXQiLCAiX2hhc05vUGF1c2VkQW5jZXN0b3JzIiwgIl9lbGFwc2VkQ3ljbGVEdXJhdGlvbiIsICJfYW5pbWF0aW9uQ3ljbGUiLCAiX3BhcmVudFRvQ2hpbGRUb3RhbFRpbWUiLCAiX3NldEVuZCIsICJfYWxpZ25QbGF5aGVhZCIsICJfcG9zdEFkZENoZWNrcyIsICJ0aW1lbGluZSIsICJfYWRkVG9UaW1lbGluZSIsICJfc2Nyb2xsVHJpZ2dlciIsICJfYXR0ZW1wdEluaXRUd2VlbiIsICJfcGFyZW50UGxheWhlYWRJc0JlZm9yZVN0YXJ0IiwgIl9pc0Zyb21PckZyb21TdGFydCIsICJfcmVuZGVyWmVyb0R1cmF0aW9uVHdlZW4iLCAiX2ZpbmROZXh0UGF1c2VUd2VlbiIsICJfc2V0RHVyYXRpb24iLCAiX29uVXBkYXRlVG90YWxEdXJhdGlvbiIsICJfcGFyc2VQb3NpdGlvbiIsICJfY3JlYXRlVHdlZW5UeXBlIiwgIl9jb25kaXRpb25hbFJldHVybiIsICJfY2xhbXAiLCAiZ2V0VW5pdCIsICJjbGFtcCIsICJfaXNBcnJheUxpa2UiLCAiX2ZsYXR0ZW4iLCAidG9BcnJheSIsICJzZWxlY3RvciIsICJzaHVmZmxlIiwgImRpc3RyaWJ1dGUiLCAiX3JvdW5kTW9kaWZpZXIiLCAic25hcCIsICJyYW5kb20iLCAicGlwZSIsICJ1bml0aXplIiwgIm5vcm1hbGl6ZSIsICJfd3JhcEFycmF5IiwgIndyYXAiLCAidmFsdWUiLCAid3JhcFlveW8iLCAiX3JlcGxhY2VSYW5kb20iLCAibWFwUmFuZ2UiLCAiaW50ZXJwb2xhdGUiLCAicCIsICJmdW5jIiwgImkiLCAiX2dldExhYmVsSW5EaXJlY3Rpb24iLCAiX2NhbGxiYWNrIiwgImNvbnRleHQiLCAiX2ludGVycnVwdCIsICJfY3JlYXRlUGx1Z2luIiwgImNvbmZpZyIsICJfaHVlIiwgInNwbGl0Q29sb3IiLCAiX2NvbG9yT3JkZXJEYXRhIiwgInYiLCAiX2Zvcm1hdENvbG9ycyIsICJfY29sb3JTdHJpbmdGaWx0ZXIiLCAiX2xpc3RlbmVycyIsICJfdGljayIsICJfd2FrZSIsICJfcGFyc2VPYmplY3RJblN0cmluZyIsICJfdmFsdWVJblBhcmVudGhlc2VzIiwgIl9jb25maWdFYXNlRnJvbVN0cmluZyIsICJfaW52ZXJ0RWFzZSIsICJfcGFyc2VFYXNlIiwgIl9pbnNlcnRFYXNlIiwgImVhc2VPdXQiLCAiZWFzZUluT3V0IiwgIl9lYXNlSW5PdXRGcm9tT3V0IiwgIl9jb25maWdFbGFzdGljIiwgImFtcGxpdHVkZSIsICJwZXJpb2QiLCAiX2NvbmZpZ0JhY2siLCAib3ZlcnNob290IiwgIkdTQ2FjaGUiLCAiQW5pbWF0aW9uIiwgIl9yZXNvbHZlIiwgIlRpbWVsaW5lIiwgInJlbmRlciIsICJnZXRCeUlkIiwgImdldFR3ZWVuc09mIiwgIl9hZGRDb21wbGV4U3RyaW5nUHJvcFR3ZWVuIiwgIl9hZGRQcm9wVHdlZW4iLCAiX3Byb2Nlc3NWYXJzIiwgIl9jaGVja1BsdWdpbiIsICJfaW5pdFR3ZWVuIiwgIl91cGRhdGVQcm9wVHdlZW5zIiwgIl9hZGRBbGlhc2VzVG9WYXJzIiwgIl9wYXJzZUtleWZyYW1lIiwgIl9wYXJzZUZ1bmNPclN0cmluZyIsICJUd2VlbiIsICJhIiwgIl9zZXR0ZXJQbGFpbiIsICJfc2V0dGVyRnVuYyIsICJfc2V0dGVyRnVuY1dpdGhQYXJhbSIsICJfc2V0dGVyQXR0cmlidXRlIiwgIl9nZXRTZXR0ZXIiLCAiX3JlbmRlclBsYWluIiwgIl9yZW5kZXJCb29sZWFuIiwgIl9yZW5kZXJDb21wbGV4U3RyaW5nIiwgIl9yZW5kZXJQcm9wVHdlZW5zIiwgIl9hZGRQbHVnaW5Nb2RpZmllciIsICJfa2lsbFByb3BUd2VlbnNPZiIsICJfc2V0dGVyV2l0aE1vZGlmaWVyIiwgIl9zb3J0UHJvcFR3ZWVuc0J5UHJpb3JpdHkiLCAiUHJvcFR3ZWVuIiwgIl9kaXNwYXRjaCIsICJfb25NZWRpYUNoYW5nZSIsICJDb250ZXh0IiwgImYiLCAibWF0Y2hNZWRpYSIsICJ0IiwgIk1hdGNoTWVkaWEiLCAicHJvcGVydHkiLCAidW5pdCIsICJ1bmNhY2hlIiwgIl9zZXREZWZhdWx0czIiLCAiX2dldFBsdWdpblByb3BUd2VlbiIsICJfYWRkTW9kaWZpZXJzIiwgIl9idWlsZE1vZGlmaWVyUGx1Z2luIiwgImluaXQiLCAidHdlZW4iLCAibmFtZSIsICJfd2luIiwgIl9kb2MiLCAiX3JldmVydGluZyIsICJfd2luZG93RXhpc3RzIiwgIl9iaWdOdW0iLCAiX3JlbmRlckNTU1Byb3AiLCAiX3JlbmRlclByb3BXaXRoRW5kIiwgIl9yZW5kZXJDU1NQcm9wV2l0aEJlZ2lubmluZyIsICJfcmVuZGVyQ1NTUHJvcFdpdGhCZWdpbm5pbmdBbmRFbmQiLCAiX3JlbmRlclJvdW5kZWRDU1NQcm9wIiwgIl9yZW5kZXJOb25Ud2VlbmluZ1ZhbHVlIiwgIl9yZW5kZXJOb25Ud2VlbmluZ1ZhbHVlT25seUF0RW5kIiwgIl9zZXR0ZXJDU1NTdHlsZSIsICJfc2V0dGVyQ1NTUHJvcCIsICJfc2V0dGVyVHJhbnNmb3JtIiwgIl9zZXR0ZXJTY2FsZSIsICJfc2V0dGVyU2NhbGVXaXRoUmVuZGVyIiwgIl9zZXR0ZXJUcmFuc2Zvcm1XaXRoUmVuZGVyIiwgIl9zYXZlU3R5bGUiLCAiX3JlbW92ZUluZGVwZW5kZW50VHJhbnNmb3JtcyIsICJfcmV2ZXJ0U3R5bGUiLCAiX2dldFN0eWxlU2F2ZXIiLCAiX2NyZWF0ZUVsZW1lbnQiLCAiX2dldENvbXB1dGVkUHJvcGVydHkiLCAiX2NoZWNrUHJvcFByZWZpeCIsICJfaW5pdENvcmUiLCAiX2dldFJlcGFyZW50ZWRDbG9uZUJCb3giLCAiX2dldEF0dHJpYnV0ZUZhbGxiYWNrcyIsICJfZ2V0QkJveCIsICJfaXNTVkciLCAiX3JlbW92ZVByb3BlcnR5IiwgIl9hZGROb25Ud2VlbmluZ1BUIiwgIl9jb252ZXJ0VG9Vbml0IiwgIl9nZXQiLCAiX3R3ZWVuQ29tcGxleENTU1N0cmluZyIsICJfY29udmVydEtleXdvcmRzVG9QZXJjZW50YWdlcyIsICJfcmVuZGVyQ2xlYXJQcm9wcyIsICJfaXNOdWxsVHJhbnNmb3JtIiwgIl9nZXRDb21wdXRlZFRyYW5zZm9ybU1hdHJpeEFzQXJyYXkiLCAiX2dldE1hdHJpeCIsICJfYXBwbHlTVkdPcmlnaW4iLCAiX3BhcnNlVHJhbnNmb3JtIiwgIl9maXJzdFR3b09ubHkiLCAiX2FkZFB4VHJhbnNsYXRlIiwgIl9yZW5kZXJOb24zRFRyYW5zZm9ybXMiLCAiX3JlbmRlckNTU1RyYW5zZm9ybXMiLCAiX3JlbmRlclNWR1RyYW5zZm9ybXMiLCAiX2FkZFJvdGF0aW9uYWxQcm9wVHdlZW4iLCAiX2Fzc2lnbiIsICJfYWRkUmF3VHJhbnNmb3JtUFRzIiwgImluaXQiLCAicmVuZGVyIiwgImNhbnZhc0VsIiwgImFwcEVsIl0KfQo=
