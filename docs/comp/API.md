# The components of this copy

Made by `_make-standalone.sh` of js-components from the sources in `_sources.txt`: do not edit it, run the script
again. For each component: its params (a param left out takes its default), the functions of the object it
returns, its style packages (`styleName`) and the functions of the component that its header names. The
examples and the details are in the header of its source (`comp/<name>.js` of js-components).

## Tooltip

`comp/tooltip.js` v26.12

Params:

- `target: null`
- `hintText: ""`
- `hintPosition: "top"`: "top", "left", "bottom", "right"
- `lbl_fontSize: 12`
- `lbl_spaceX: 8`
- `lbl_spaceY: 3`
- `lbl_color: "rgba(255, 255, 255, 0.90)"`
- `lbl_textColor: "rgba(0, 0, 0, 0.85)"`
- `lbl_round: 3`
- `lbl_border: 1`
- `lbl_borderColor: "rgba(0, 0, 0, 0.9)"`
- `lbl_arrow: 0`: px: the side of the arrow (0: no arrow)
- `content: null`: function (bubble): its own objects in the bubble, in place of hintText
- `trigger: "hover"`: "hover": it follows the mouse; "click": a popover (it stays, its content can be clicked)
- `look: null`: Tooltip.BUBBLE_LOOK keys over the lbl_ ones (Ex: { shadow, padding: [16, 14], contentGap })
- `styleName: ""`: a look of Tooltip.looks under look ("minimal", "minimalDark"). "": the lbl_ params
- `scale: null`: every size of the bubble multiplied (Ex: 1.5); null: basic.uiScale when the bubble opens
- `visible: 0`

Functions: `setHintText(text)`, `hideHint()`, `setLbl_color(color)`

Of the component: `Tooltip.show(target, text, look, side = "top", content = null)`, `Tooltip.openPopover(target, content, look, side = "bottom", text = "", options = {})`, `Tooltip.closePopover()`

## SmartButton

`comp/smart-button.js` v26.12

Params:

- `key: "0"`
- `styleName: "ozden"`: the template (SmartButton.styles): "ozden" (the default) ... "ozden4", "pill", "outlined", "ozdenDark" ... "ozden4Dark", "light" (ozden2), "dark" (ozden2Dark), "minimal", "minimalDark", "minimalDanger", "minimalDangerDark"
- `tone: ""`: a color of the kit (SmartButton.tones): "white", "cyan", "orange", "yellow", "green", "blue", "cyanDark"..., "ink" / "inkDark" (minimal). "": the gray of the template. setTone()
- `width: "auto"`: an icon button (labelText: "") is a square
- `height: 44`: "auto": as high as its padding and content (an icon on top of a text is "auto")
- `labelText: "Button"`: "": an icon button
- `allowHtml: 0`: 1: labelText is HTML (only for your own texts)
- `iconFile: ""`: "": no icon (Ex: "../comp/smart-button/alert-black.png")
- `iconPosition: "left"`: "left", "top"
- `enabled: 1`: 0: gray, can not be pressed (set later with setEnabled)
- `ariaLabel: ""`: "": labelText is read. An icon button needs it (Ex: "Delete")
- `waiting: 0`: 1: it waits (set later with setWaiting)
- `waitingType: "clock"`: "clock" (the default wait) or "dots"
- `animated: 1`: 1: pressed it gets smaller and darker (style.press). setAnimated()
- `ripple: 0`: 1: a wave from the pressed point (it works with animated: 0 too). setRipple()
- `ask: ""`: "Click again to delete.": two clicks (the first one asks with an orange button and this text in a bubble). setAsk()
- `onBeforeClick: null`: function (self): false stops the press, with no ask either
- `onClick: function (self)`: Not called while waiting
- `onWaitingEnd: function (self)`: The wait ended (setWaiting(0))
- `style: { layout, icon, label, box, hover, ask, focus, disabled, press, ripple, waiting }`: ozden (the default template)

Functions: `setLabelText(text)`, `setIcon(file)`, `setAnimated(value)`, `setRipple(value)`, `setEnabled(value)`, `cancelAsk()`, `setAsk(text)`, `press()`, `setStyle(style)`, `setTone(toneName)`, `setWaiting(value, delay = 0)`

Style packages: `ozden`, `ozden2`, `ozden3`, `ozden4`, `pill`, `outlined`, `ozdenDark`, `ozden2Dark`, `ozden3Dark`, `ozden4Dark`, `light`, `dark`, `minimal`, `minimalDark`, `minimalDanger`, `minimalDangerDark`

Of the component: `SmartButton.createClockSvg(clockStyle)`

## Toast

`comp/toast.js` v26.12

Params:

- `key: ""`: Same key: updates the visible toast.
- `type: "info"`: "success", "error", "warning", "info", "loading"
- `titleText: ""`
- `messageText: ""`
- `allowHtml: 0`: 0: titleText and messageText are shown as text. 1: As HTML (use only your own texts).
- `duration: null`: ms. null: Toast.options.durations[type]. 0: Stays until it is closed.
- `closable: 1`: 1: Close button
- `showProgress: 1`: 1: Time bar
- `pauseOnHover: 1`
- `action: null`: { text: "Undo", onClick: function (toast) {} } onClick returns false: the toast stays open.
- `position: null`: null: Toast.options.position
- `theme: null`: null: Toast.options.theme
- `scale: null`: every size multiplied (Ex: 1.5). null: Toast.options.scale
- `onClick: null`: function (toast) {} Click on the toast (not on the buttons)
- `onClose: function (self, reason)`: reason: "timeout", "close", "action", "limit", "api"
- `style: { card, icon, texts, title, message, action, close, progress }`: (its sizes are px, multiplied by scale)

Functions: `update(values = {})`, `bump()`, `close(reason = "api")`

Of the component: `Toast.show(params = {})`, `Toast.success(message, params = {})`, `Toast.error(message, params = {})`, `Toast.promise(promise, texts = {}, params = {})`, `Toast.setOptions(values = {})`

## SparkLineBox

`comp/spark-line-box.js` v26.12

Params:

- `key: "0"`
- `width: 200`
- `height: 80`
- `titleText: "Sold Items"`
- `valueText: "1.3K"`
- `allowHtml: 0`: 1: titleText, valueText, trendText and the text of valueFormat are HTML (only for your own texts)
- `iconFile: ""`: "": No icon
- `lineColor: "tomato"`
- `values: []`: [10, 20, { value: 15, color: "orange" }]
- `maxPoints: 30`: How many values are shown
- `minValue: null`: null: Auto. 0: The base line is always zero.
- `maxValue: 0`: 0: Auto (the biggest visible value is the top of the graph)
- `curve: "smooth"`: "smooth", "linear"
- `showArea: 1`: 1: Light fill under the line
- `showLastDot: 1`: 1: A dot on the last value
- `showMinMax: 0`: 1: Dots on the smallest and the biggest value
- `showTrend: 1`: 1: Trend badge (last value compared with the first visible value)
- `trendText: ""`: Your own badge text. "": Calculated. (Ex: "▲ 12%")
- `showTooltip: 1`: 1: Tooltip with the value on mouse over
- `animated: 1`: 1: The line moves with a short motion when a value is added.
- `valueFormat: function (value)`: Tooltip text
- `onClick: function (self)`
- `style: { box, text, title, valueText, icon, trend, graph, tooltip }`

Functions: `addValue(value, color)`, `setValues(values)`, `getValues()`, `getLastValue()`, `clear()`, `setTitleText(text)`, `setValueText(text)`, `setIcon(iconFile)`, `setLineColor(color)`, `setMaxValue(maxValue)`, `setMinValue(minValue)`, `setTrendText(text)`, `setMaxPoints(maxPoints)`, `refresh()`

## Toggle

`comp/toggle.js` v26.12

Params:

- `key: "0"`
- `width: 70`: Standard box features are added automatically.
- `height: 40`
- `spacing: 3`: px: between the track and the knob
- `value: 0`
- `invertColor: 0`
- `offButtonScale: 0.6`: The size of the knob when off. (1: the same size as on)
- `onMark: ""`: Shows when on: "check", "cross" or a text ("ON"). "": nothing
- `offMark: ""`: Shows when off
- `markPlace: "track"`: "track": on the free side of the track, "knob": in the knob (Only at create time)
- `animated: 1`: 1: small motions of a toggle with marks. (box.setAnimated(0/1))
- `focusRingColor: "#141414"`: the ring of the keyboard focus, on the edge of the track. "": none
- `markStyle: { size, lineWidth, fontSize, color, selectedColor }`
- `onChange: function (self)`: self.value changed (a click, a key, setValue()). Not at create time, not with setValue(value, 1)
- `backgroundStyle: { color, selectedColor, border, borderColor, sele… }`: The track
- `buttonStyle: { color, selectedColor, border, round, shadow, se… }`: The knob
- `styleName: "ozden"`: "ozden", "ozdenDark", "light", "dark", "classic", "float", "round", "slim", "outline", "square", "tick", "badge", "label", "minimal", "minimalDark" or a name added to Toggle.styles
- `style: {}`: WHY: the look is in the params above; the packages are packages of params (see Toggle.styles).

Functions: `switch()`, `setValue(value, silent = 0)`, `setBackgroundSelectedColor(color)`, `setState(state)`, `setMarks(onMark, offMark)`, `setAnimated(value)`, `setSecondState(state)`, `refresh()`

Style packages: `ozden`, `ozdenDark`, `light`, `dark`, `classic`, `float`, `round`, `slim`, `outline`, `square`, `tick`, `badge`, `label`, `minimal`, `minimalDark`

## SliderField

`comp/slider-field.js` v26.12

Params:

- `key: "0"`
- `width: 320`
- `height: 44`
- `labelText: ""`: Text at the left. Ex: "Width"
- `value: 0`
- `minValue: 0`
- `maxValue: 10`
- `step: 1`
- `precision: "auto"`: Decimals shown and used for rounding. "auto": the decimals of the step (0.25 -> 2)
- `unitText: ""`: After the value. Ex: "px", " kg" (with the space)
- `editable: 1`: 1: A click on the value opens the typing.
- `showTicks: 1`: 1: Dots for the steps in the empty part.
- `maxTicks: 30`: More steps than this -> fewer dots
- `enabled: 1`
- `ariaLabel: "Value"`: Used when labelText is empty
- `valueFormat: function (value, self)`: Text of the value
- `onChange: function (self)`: self.value (also while dragging)
- `onChangeEnd: function (self)`: After a drag, a key step or a typed value
- `styleName: "light"`: "light" ("classic": its old name), "dark", "modern", "ozden", "minimal", "minimalDark" or a name added to SliderField.styles
- `style: { box, boxFocus, fill, handle, tick, label, value, input, disabled }`: The base of every package (a light gray field with a gray fill): a package changes only some keys

Functions: `setValue(value, silent = 0)`, `getValue()`, `increase(steps = 1)`, `decrease(steps = 1)`, `setRange(min, max)`, `setMinValue(min)`, `setMaxValue(max)`, `setStep(step)`, `setPrecision(precision)`, `setLabelText(text)`, `setUnitText(text)`, `setShowTicks(showTicks)`, `setEnabled(enabled)`, `formatNumber(value)`, `focus()`, `refresh()`

Style packages: `light`, `dark`, `ozden`, `modern`, `classic`, `minimal`, `minimalDark`

## TextField

`comp/text-field.js` v26.12

Params:

- `key: "0"`
- `styleName: "light"`: "light", "dark", "modern" ("classic": its old name), "modernDark", "ozden", "ozdenDark", "minimal", "minimalDark" or a name added to TextField.styles
- `type: "text"`
- `width: 350`
- `height: "auto"`
- `leftPadding: 20`
- `rightPadding: 60`
- `titleFontSize: 16`: THE SIZES (the minimal packages make them small)
- `inputFontSize: 20`
- `inputHeight: 40`: px: the row of the text
- `fieldPadding: 14`: px: over and under the title and the text (titlePosition "inside")
- `descriptionFontSize: 14`
- `titlePosition: "inside"`: "inside": the title in the field, over the text. "above": the title over the field (the field is only the row of the text). (Only at create time)
- `titleGap: 4`: px between the title and the field (titlePosition "above")
- `titleText: "INPUT NAME"`
- `placeholder: "input value"`
- `value: ""`
- `maxLength: 30`: 0: no limit (as TextAreaField)
- `showDescription: 0`
- `descriptionText: ""`
- `allowHtml: 0`: 1: titleText, descriptionText and unitText are HTML (only for your own texts)
- `backgroundColor: "#F6F6F6"`
- `focusBackgroundColor: "#F3F4E0"`
- `hoverBackgroundColor: ""`: the field under the mouse (not while it is selected). "": no change
- `lineColor: "#373836"`
- `focusLineColor: "#3D7A6B"`: the accent of the kit (#65A293 was 2.7 : 1 on the field)
- `backBorderColor: Black(0)`
- `focusBackBorderColor: Black(0)`
- `focusBackBorderWidth: 1`: px of the edge while the field is selected: 1 only the edge, 2 the edge and a 1 px line inside it
- `hoverBackBorderColor: ""`: the edge under the mouse (not while it is selected). "": no change
- `backBorderTopRound: 2`
- `backBorderBottomRound: 0`
- `titleTextColor: "#555555"`
- `titleBold: 0`: 1: the title in bold (opensans-bold)
- `titleLetterSpacing: ""`: "": normal. Ex: "0.06em"
- `inputTextColor: "#373836"`
- `inputColorScheme: ""`: "": the page's. "dark": the autofill colors of the browser stay dark (on a dark field)
- `placeholderColor: ""`: "": the color of the browser
- `descriptionTextColor: "#999999"`
- `warningBallBorderColor: "#373836"`
- `required: 0`
- `requiredText: "Required"`
- `requiredColor: "white"`
- `warningText: "Invalid value format"`
- `warningColor: "#E5885E"`
- `animatedWarningBall: 1`
- `warningBallType: "color"`: "color": colored ball, "icon": icon image
- `warningBallSize: 16`: px: the colored ball (warningBallType "color")
- `warningBallBorder: 2`: px: the edge of the colored ball (warningBallBorderColor)
- `warningBorderColor: ""`: the edge of the field while it shows a warning (not while typing). "": no change
- `warningIconSize: 20`
- `requiredIconFile: ""`: image path or data URI. "": built-in icon
- `warningIconFile: ""`: image path or data URI. "": built-in icon
- `requiredIconColor: "#373836"`: built-in required icon color (built-in warning icon uses warningColor)
- `tooltipStyle: { color, hintColor, textColor, border, borderColo… }`: The tooltip of the warning ball (required / warning text), and of the buttons of the field (the show password button of PasswordField)
- `selectStyle: { color, round, spacing, invertIconColor, listBac… }`: The select inside the field (the protocol of UrlField, a TinySelect) and its open list WHY a ground a little darker than the field (in every package but minimal): it shows that there is something to choose, and the space at the start of the select sits right on it (with no ground it looked pushed in).
- `showLeftBox: 0`
- `showRightBox: 0`
- `showUnit: 0`
- `createInput: 1`
- `unitText: ""`
- `unitStyle: { padding, color, textColor, round, fontSize }`
- `onFocus: function (self)`
- `onBlur: function (self)`
- `onChange: function (self)`: the user changed the text (not at create time, not by setValue())

Functions: `applyFormattedValueToInput(value)`, `checkIfInputIsRequiredAndEmpty()`, `isValid()`, `checkInputValue()`, `showWarningIfNotValid(isValid)`, `setTitleText(titleText)`, `setDescriptionText(descriptionText)`, `setMaxLength(count)`, `setPlaceholder(text)`, `setValue(value)`, `getValue()`, `paintFocus(isFocused)`, `applyTextColors(fieldElement)`, `setBackgroundColor(color)`, `setFocusBackgroundColor(color)`, `setLineColor(color)`, `setFocusLineColor(color)`, `setRequired(isRequired)`, `setRequiredText(text)`, `setWarningText(text)`, `setWarningColor(color)`, `setRequiredIcon(path)`, `setWarningIcon(path)`, `setUnitText(text)`, `focusFunc()`, `blurFunc()`, `inputFunc()`

Style packages: `light`, `dark`, `modern`, `modernDark`, `ozden`, `ozdenDark`, `classic`, `minimal`, `minimalDark`

## PasswordField

`comp/password-field.js` v26.12. Made from TextField: its params and functions too.

Params:

- `required: 0`
- `requiredText: "Password must be entered"`
- `type: "password"`
- `titleText: "PASSWORD"`
- `placeholder: "Enter your password"`
- `warningText: ""`
- `warningColor: "#E5885E"`
- `maxLength: 25`
- `showPassword: 0`
- `showShowPasswordButton: 1`: enable show/hide icon by default
- `showPasswordIconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`: an eye (a page can give its own picture)
- `hidePasswordIconFile: "data:image/svg+xml;utf8," + encodeURIComponent…`: a crossed eye
- `eyeIconSize: ""`: px: the size of the eye (both icons). "": by the height of the field (32; a small field less)
- `showPasswordHintText: "Show Password"`
- `hidePasswordHintText: "Hide Password"`
- `minLength: 0`
- `minLengthWarningText: ""`: "": "Password must be at least (minLength) characters"
- `mustUseNumber: 0`
- `mustUseNumberWarningText: "Password must contain at least one number"`
- `mustUseLetter: 0`
- `mustUseLetterWarningText: "Password must contain at least one letter"`
- `mustUseUppercase: 0`
- `mustUseUppercaseWarningText: "Password must contain at least one uppercase l…`
- `mustUseLowercase: 0`
- `mustUseLowercaseWarningText: "Password must contain at least one lowercase l…`
- `mustUseSpecialChar: 0`
- `mustUseSpecialCharWarningText: "Password must contain at least one special cha…`
- `invertIconColor: 0`

Functions: `isValid()`, `setShowPassword(show)`, `refresh()`

