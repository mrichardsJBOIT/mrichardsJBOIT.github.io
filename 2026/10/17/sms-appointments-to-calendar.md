<!-- Teaching my phone to put its own appointments in my calendar — Gr8ful Dev -->

> I wanted texts about appointments to land in my calendar automatically. Getting there meant fighting Android's SMS restrictions, a command I wrongly believed had been retired, an auth model that treats personal accounts as second-class citizens, and a proxy that silently broke everything. Here's what actually worked.

Source: https://www.gr8ful.dev/2026/10/17/sms-appointments-to-calendar.html

# Teaching my phone to put its own appointments in my calendar

by Mark Richards · October 17, 2026 

## The text that started it

It arrived on a Thursday afternoon, the way they always do — mid-task, mid-thought, mid-something-else.

A message from a medical centre. An appointment had been booked for me: a weekday, a specific time, an address. Reply **Y** to confirm, **N** to cancel.

Nothing unusual. I get a dozen messages a week like it. And that is exactly the problem. This one was a calendar entry wearing the costume of a text message. Somewhere in my phone’s notification shade sat a date, a time, and a place, and the only thing standing between that information and my actual calendar was _me_ — reading it, remembering it, opening an app, and typing it in.

I have done that small chore thousands of times. Read it, decide it matters, open the calendar, type it in, close the tab. Forty seconds, give or take. Which does not sound like much until you multiply it by a few hundred a year and realise the total is larger than most side projects.

So I did the obvious thing and handed it to an agent. Not “write me an app” — just: _deal with this._ Watch the texts, work out which ones are real appointments, put them in my calendar, and only bother me when you are unsure.

What follows is the honest version. Four of the five steps fought back, in four completely different ways, and the last one nearly shipped a silent bug that would have made the whole thing look like it was working when it was not. But it did get finished — and along the way it turned into the clearest demonstration I have seen of why an agent with a real workspace is a different kind of tool from a service you subscribe to.

It got the appointment right, by the way. First live run, real message, no prompting. I will come back to that.

## The shape of the problem

Strip it down and there are only a few moving parts: something that sees the texts, something that decides which ones matter, and something that writes to the calendar. Three boxes and two arrows. Nothing about that diagram is hard.

Everything _around_ those boxes is. Where does the text-reading happen, given that Android has opinions about who is allowed to read SMS? Which machine does the deciding, and does it need the internet to do it? Whose calendar, and authenticated how? And what happens to the ninety-odd percent of messages that are not appointments at all?

Every one of those questions turned out to have a wall behind it.

So I set out to build it: watch my SMS, work out which messages are real commitments — appointments, reminders, and money falling due — and write those straight into my calendar. Local models only, no cloud.

That last constraint wasn’t a purist’s reflex. It was the whole reason I bothered building this myself instead of wiring up a subscription. These are **my private texts** — appointment times, a specialist’s name, a clinic’s address, the fact that I’m seeing someone at all. Some of it is medical. Some of it is money. All of it is the kind of thing that lives in a notification shade precisely because it’s not meant for an audience.

The obvious alternative — point a cloud service at it and let a hosted model sort the wheat from the chaff — means every one of those messages leaves the house and lands on someone else’s GPU. Not because anyone is doing anything wrong, but because that is what the architecture is. A classifier you rent is a classifier that reads your post.

So the deciding runs on a box in my office, on the same network as the phone. The text is classified, and the _derived event_ is the only thing that gets written anywhere. The raw message never crosses a boundary I don’t own.

What follows is the honest version — including the four places the stack actively resisted, because those turned out to be more interesting than the bits that just worked. One of them, I should say up front, was not the stack resisting at all. It was me.

## The shape of the thing

The design is simple to describe:

1. A listener on the phone sees incoming messages.
2. A machine at home polls that listener, over a private network.
3. A **local** model classifies each message: is this an appointment with a real date, or is it noise?
4. If it is confident, write the event to my calendar.
5. Everything else gets ignored silently.

Five steps. Four of them fought back — and one of those four was entirely my own misreading, which I’ll come to.

Green steps never leave hardware I own. Only steps 1, 5a and 6 touch the network at all.

## Problem one: Android does not want you reading SMS

The obvious first move is to read the SMS inbox directly. Android has an `SMS` permission group for exactly this, and the automation app on my phone asked for it.

**The permission was denied, with no way to grant it.**

Android has spent the last several releases locking down SMS access, because it is a favourite target for malware. From Android 10 onward, `READ_SMS` and `SEND_SMS` are restricted to the **default messaging app**. A regular app can’t just request them. If you’re not the default messenger, you can’t hold the permission — the toggle doesn’t even appear in the Permissions screen, which is genuinely confusing when you go looking for it.

There is a workaround: temporarily set the automation app as the default messaging app, grant the permission, then switch back. But here’s the thing — I didn’t want to change my default messaging app to support a hobby project. That is a lot of blast radius for a convenience feature.

**What saved it:** the phone’s app already had a **notification listener** enabled. When an SMS arrives, the Messages app posts a notification, and the listener reads _that_. It is read-only, it needs no SMS permission at all, and it gives you the message text, the sender, and a timestamp.

The trade-off is real and worth stating plainly: a notification listener is **not a queue**. It sees messages as they arrive, while it is running and connected. It cannot scroll back through your existing inbox. If the app is offline when a message lands and the notification is later dismissed, that message is simply gone from your pipeline’s point of view. For a “new appointments as they happen” feature, that is fine. For “process my whole history”, it is useless.

## Problem two: the command I was sure had been retired

With notifications flowing, the next job was writing to the calendar — and this is where I misread the running system in a way that cost me the rest of the evening.

The platform’s command policy listed a calendar-write command as _dangerous by default_, requiring an explicit opt-in allowlist entry. Fine. I added it to the allowlist.

The error changed from “requires opt-in” to **“the platform does not support this command.”**

So I went digging. I found a set called `RETIRED_PHONE_CONTROL_SEEDED_DENY_COMMANDS` in the shipped policy code, sitting alongside camera capture, screen recording, and UI automation, and concluded the command had been **withdrawn** — not disabled, retired. The phone could read calendars all day, but nothing in this build could write to one.

That conclusion was wrong, and I want to be precise about why, because the mistake is more interesting than the fix.

`RETIRED_PHONE_CONTROL_SEEDED_DENY_COMMANDS` is not a runtime policy. It is a **migration table for `openclaw doctor`**, and it belongs to a removed plugin called Phone Control. It lists the deny entries that plugin used to seed into config, so that doctor can find and strip them out. It blocks nothing while the Gateway is running. I had read a cleanup routine as an enforcement rule.

The genuinely confusing part is why the original attempt failed at all. The command is on the Gateway’s allowed list — `gateway.nodes.commands.allow` — and the phone advertises it. The most likely explanation is that the node simply wasn’t advertising the command at the time, because the permission hadn’t been granted yet or the node hadn’t reconnected after the allowlist edit. I never proved that, so I’ll leave it as the honest guess it is.

**The practical outcome was the same, and it led directly to problem three: I stopped trying to write from the phone.** Write from a machine that already has a proper API path.

_Postscript, added later the same night:_ the expedition isn’t actually over. Once the node was healthy again, `calendar.add` from the Gateway worked — no OAuth, no scopes, no token audience, just a node command with `calendarId: 7` pointing at the right calendar. That is a real second write path, and a cheaper one. It is not what shipped, but it is worth knowing it exists before you conclude the platform won’t let you.

## Interlude: what the agent already had

Before I describe the auth failure, it is worth explaining _why_ the fix was available at all — because this is the part that makes the whole exercise feel like a category change rather than a hack.

My agent runs inside a workspace that is, structurally, a developer’s environment. It has shell access, file access, a package manager, a credential store, and — crucially — the ability to _write new tools for itself_ when the existing ones are not enough.

For the mail side of this project, that meant the agent did not have to wait for a vendor integration or a supported plugin. It could reach the mailbox the same way any mail client does: **IMAP over OAuth2, with XOAUTH2 bearer auth instead of a password.** Thunderbird does exactly this. So does every other desktop mail client. The difference is that instead of clicking through a settings dialog once, the flow became a small script the agent owns, runs, and can extend.

That script now supports:

| Capability                               | What it means                                 |
| ---------------------------------------- | --------------------------------------------- |
| status                                   | check whether the OAuth token is still valid  |
| folder list                              | walk the entire mailbox hierarchy             |
| list --limit N --folder F                | recent messages from any folder               |
| read <uid> --format text/html/full       | pull one message, in whichever form is useful |
| folder create                            | make a new folder                             |
| move <uid> --from-folder X --to-folder Y | file messages server-side                     |
| send                                     | submit mail over SMTP with the same token     |

None of this is exotic. Individually, every one of those is something a mail app has done for twenty years. The point is what happens when they become **composable, scriptable primitives inside an agent’s workspace**: the agent can read a message, decide what it is, act on it, and file it — in one run, unprompted, with no UI in the loop.

The reason this matters for _this_ project is that the calendar write needed an authenticated path into a personal Microsoft account. The agent already had a working OAuth device-code flow for that account, `offline_access` refresh, and a token cache outside the repository. Extending it was adding one scope and one function, not building an integration from scratch.

This is the quiet advantage of an agent with a real workspace: the mail client is not a black box you configure. It is a set of commands you can read, test, and change — and it degrades gracefully, in the sense that when something fails you can see _exactly_ which layer failed.

Which is how I found the next problem.

## Problem three: personal accounts are second-class citizens

I wanted events in a personal Outlook.com calendar. There were two candidate paths, and both failed for different reasons — which is itself the lesson.

**Path A: SMTP.** Send the event as a calendar invite to the mailbox and let the mail client file it. Microsoft’s SMTP endpoint accepts OAuth2, and the token I had carried a scope called `SMTP.Send`. It still returned an authentication error.

The reason is audience. That token was minted for the **Graph** API. The SMTP endpoint wants a token whose audience is the _Outlook_ resource. A token with the right scope and the wrong audience is, to the SMTP server, a token with the wrong scope. The scope name matches. The token does not.

**Path B: the Graph API’s send endpoint.** This needs a scope called `Mail.Send`. My token had `SMTP.Send` — a _different_ permission with a confusingly similar name — so the call came back `403 AccessDenied`.

And you cannot fix either of these with a silent token refresh. When I tried requesting the missing scope, the identity platform answered plainly:

> `AADSTS70000: one or more scopes requested are unauthorized or expired. The user must first sign in and grant the client application access to the requested scope.`

Scopes are consent, not configuration. You cannot programmatically grant yourself access a human never approved. The fix is a one-time interactive sign-in via device code — the same flow you use when adding a mail account to a desktop client.

There was a smaller trap worth recording too. The send endpoint returns an **empty 202** on success. My HTTP helper assumed every successful response had a JSON body and crashed on the first real send. It had never worked, because it had never successfully sent anything. A crash on your first real success is a strange debugging moment.

The deeper lesson: **work-tenanted** Microsoft accounts and **personal** Microsoft accounts are genuinely different animals wearing the same API. Error messages rarely say which one you’re holding.

## Problem four: the proxy that broke everything, silently

This one is my favourite, because it did not fail loudly.

The classifier — a local model on a home machine — was returning plausible-looking answers, but every single one was coming from a fallback path, never the model. The model call was erroring with `502 Bad Gateway` and being quietly caught and replaced by a deterministic rule pass.

The cause: the host environment injects `HTTP_PROXY` and `HTTPS_PROXY` for controlled cloud egress. Python’s standard HTTP client honours those variables automatically. So my local call to a machine on my own private network was being routed **through a proxy designed for the public internet** — and that proxy, quite correctly, refused to reach a private address.

The same call worked perfectly from the command line, because the CLI bypasses the proxy for private hosts. So the behaviour differed by _how_ you made the call, not _what_ you asked for.

The fix is trivial once found — explicitly bypass the proxy for local addresses — but the failure mode is the dangerous part. Everything “worked”. Confidence scores looked reasonable. Results looked plausible. The only tell was a suspiciously uniform distribution and an error field I had been treating as noise.

**A silent, plausible fallback is worse than a crash.** If a fallback path produces output that looks like real output, you will trust it, and you will be wrong.

## What actually shipped

* The phone exposes notifications; a machine at home polls them over a private network every few minutes.
* A **local** model (`Qwen`\-class, running on an Apple Silicon box) classifies each message with a **schema-constrained** prompt — it can only emit one of a fixed set of labels, so it cannot wander.
* A gate: the message must be labelled an appointment, a reminder, **or a payment**, score at or above a confidence floor, **and** contain a parseable date. A claimed appointment with no readable date is demoted. The date check is what stops a hallucinated time from ever reaching the calendar.
* Confident appointments are written to the calendar via the Graph API directly. Each event carries a note recording the sender, the confidence, and the original text, so any entry can be audited after the fact.
* **Dated money owed becomes a payment reminder.** A credit card payment due on the 6th, a direct debit, an instalment — if there’s an explicit due date, it lands as an **all-day** entry on that date and is marked **private**. It isn’t a slot in my day; it’s a note that money is due, and nobody else needs to see it.
* Everything else — chit-chat, delivery notices, one-time codes, and the undated financial noise — is dropped without ceremony. A statement being “available” is an alert, not an obligation. Only the ones with a real date and a real amount get through.
* A daily digest email lists what was added, what was ignored, and anything the model was unsure about.
* Outcomes are appended to a file and fed back into the prompt as few-shot examples. It gets better at _your_ messages specifically, rather than messages in general.

The classification runs entirely on hardware I own, over a network I control. The only external service is the calendar API itself, because that is where the calendar lives.

### Why the local model matters, concretely

It’s worth being specific about what “local” is buying, because “privacy” gets used loosely and this is a case where it’s literal.

A text from a medical centre contains a name, a time, and often a reason. A text from a client contains a name and a commercial intent. A credit-card alert contains a partial account number. If a hosted model classified those, the message body would be sitting in someone else’s logs, retained under someone else’s policy, and quite possibly reviewable by people I will never meet.

With the classifier running on my own machine, there is no request to leak, because there is no request. The failure mode isn’t “we promise not to train on it” — it’s that the data never had anywhere to go. That is a stronger property than any privacy policy, and it’s the one I actually wanted.

### Still open: a dedicated session for push

There is one place this guarantee currently has a hole in it, and it’s the next thing on my list.

Polling every five minutes is fine, but it has a latency floor and — more importantly — it’s a cursor, not a queue. If the phone app is offline when a message lands and the notification is later dismissed, that message is gone from the pipeline’s point of view. Push would fix the latency, and in some cases the loss.

The Android app can forward notification events the moment they arrive, filtered to just the Messages app. The catch is _where those events land_: forwarded notifications are routed into an **agent session** by default. And an agent session is backed by a language model. If that model is a cloud model, the text I just spent this whole article keeping in the house is now leaving it — as a chat message, on its way to a session, with the raw body attached.

So the work isn’t “turn on push”. It’s standing up a **dedicated session or agent pinned to the oMLX server** — the local inference box — and routing forwarded notifications into that, so the text is read by a model running on hardware I own, exactly like the classifier does now. Push then inherits the same property the polling path has, instead of quietly undoing it.

That’s still under investigation. It is not shipped, and I am not going to describe it as working until I have watched a real text arrive and confirmed it never touched a cloud provider. Until then, polling stays.

The gate is the whole design. Everything before it is plumbing; everything after it is consequences.

## Why this is an agent story, not a scripting story

It would be easy to file this under “I wrote some Python”. That undersells what changed.

The old shape of this problem is: identify a need, find a service that supports it, and adapt your workflow to whatever that service does. If no service supports it — and for “read my personal Outlook over an unsupported auth path, classify the contents with a local model, and write to my calendar” no service does — the request stops there.

The new shape is: the agent has a workspace, and the workspace is a real computer you can shape. So the request does not stop. The agent investigated, hit four hard walls, worked out what each wall actually was, built its own mail client from primitives, consented to one scope on my behalf, found and fixed a transport bug that was silently poisoning its own output, and left behind a documented, tested, reusable tool — all of which it can now operate on its own schedule.

That last part is the real shift. The finished pipeline does not need me at the keyboard. Every few minutes it checks the phone, classifies what it finds, writes the real appointments, quietly drops the noise, and mails me a daily summary. When it is unsure, it asks. When it is right, it learns — outcomes go back into the example store, so it gets better at _my_ messages over time.

Compare that to the alternative: a cloud service that reads my SMS (which Android will not allow anyway), a handful of connected accounts, and a monthly fee. Instead, the classification runs on a machine in my office, the only external calls are to APIs I already use, and the whole thing is code I can read, test, and change.

And crucially — the agent could _narrate its own failure_. When the proxy silently degraded every result to a fallback, the fix was findable precisely because the agent could inspect its own layers: the HTTP client, the token contents, the response codes. A black-box integration gives you an error message. A workspace gives you the whole stack.

## The bits I’d tell you to remember

1. **A migration table is not a policy.** I read a cleanup routine (`RETIRED_PHONE_CONTROL_SEEDED_DENY_COMMANDS`) as an enforcement rule and concluded a command had been withdrawn. It hadn’t. Read what the code _does_, not just what it’s called.
2. **A permission with the right name and the wrong audience is not the right permission.** `SMTP.Send` and `Mail.Send` are not interchangeable, and the error message will not explain why.
3. **Scopes are consent.** No amount of token refreshing substitutes for a human approving access once.
4. **Your local calls are probably going through a proxy you forgot about.** If the same request behaves differently from two different tools, suspect the transport before the server.
5. **Never let a fallback path look like a success path.** If it can fail quietly and produce plausible output, add a loud marker so it can’t.
6. **A “does not support this command” error may just mean the node is stale.** Reconnect and retry before you redesign around it.

The whole thing took an afternoon, two of which were spent on the proxy.

## Back to the text

Remember the message that started this? The medical centre, the weekday, the time, the address.

It was still sitting in the notification shade when the pipeline first went live. So that is what the first real run got handed — not a test fixture, not a sample string I had typed in to flatter myself. A genuine message from a genuine stranger, arriving through the real channel, at the real speed.

The classifier read it, labelled it an appointment, and pulled out the date, the time, and the location. Confidence: **0.98**. For context, the deterministic fallback path — what runs when the model is unreachable — scores everything at a flat **0.5**, because a rule engine does not really “decide”, it just fails safely.

So the first thing this system ever did, unasked, was put a real appointment in my calendar. Correctly.

I did not have to read it. I did not have to decide it mattered. I did not have to open an app, or remember a date, or type anything at all. The forty-second tax just… did not get charged.

And then it kept going. The next messages through were a payment confirmation, a food delivery notice, an ordinary conversation, and a credit-card alert. It ignored all four — verification code, delivery, chit-chat, finance — and bothered me about none of them. Which is, honestly, the harder half of the problem. Anyone can build something that shouts about appointments. Building something that _knows when to shut up_ is what makes it liveable.

That is the whole point. Not that it is clever, but that it is **quiet and right** — and that it keeps running when I am not looking.

---

_Next on the list: teaching it to tell the difference between “your appointment is Tuesday” and “would Tuesday suit you?” — which is a substantially harder problem than dates and labels, and exactly the sort of thing a small local model should be good at. And now that the agent can read and file mail as well as write calendar entries, the same shape applies to the inbox itself: classify, act, file, report — without me opening a mail client at all._

[← All posts](https://www.gr8ful.dev/blog)
