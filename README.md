<p align="center">
  <img src="https://raw.githubusercontent.com/Masatoooo/spicetify-cosmic-violet/main/images/banner.jpg" alt="Cosmic Violet: a violet night sky with comets, and Luna, an anime girl wearing star headphones" width="100%">
</p>

<p align="center">
  A Spicetify theme with a sky that moves, lyrics that glow, and an avatar that listens along.
</p>

<p align="center">
  <a href="#install"><b>Install</b></a> &nbsp;&nbsp;&nbsp;
  <a href="#choose-your-avatar"><b>Avatars</b></a> &nbsp;&nbsp;&nbsp;
  <a href="#lyrics"><b>Lyrics</b></a> &nbsp;&nbsp;&nbsp;
  <a href="#settings"><b>Settings</b></a> &nbsp;&nbsp;&nbsp;
  <a href="#if-something-looks-wrong"><b>Help</b></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Spicetify-theme-B79CFF?style=flat-square&labelColor=160F36" alt="Spicetify theme">
  <img src="https://img.shields.io/github/stars/Masatoooo/spicetify-cosmic-violet?style=flat-square&color=B79CFF&labelColor=160F36" alt="GitHub stars">
  <img src="https://img.shields.io/github/last-commit/Masatoooo/spicetify-cosmic-violet?style=flat-square&color=B79CFF&labelColor=160F36" alt="Last commit">
  <img src="https://img.shields.io/badge/license-MIT-B79CFF?style=flat-square&labelColor=160F36" alt="MIT license">
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/Masatoooo/spicetify-cosmic-violet/main/images/demo.webp" alt="Luna follows the pointer, cheers when clicked, and is swapped for the moon cat and then for no avatar" width="100%">
  <br>
  <sub>Shown with placeholder playlists and covers.</sub>
</p>

## Install

### From Marketplace

1. Open **Marketplace** in Spotify and go to **Themes**.
2. Search for **Cosmic Violet**.
3. Select **Install**.

### By hand

1. Download this repository and copy `user.css`, `color.ini` and `theme.js` into a new folder named `CosmicViolet`, inside your Spicetify `Themes` folder.
2. Run:

   ```sh
   spicetify config current_theme CosmicViolet color_scheme cosmic inject_theme_js 1
   spicetify apply
   ```

<details>
<summary>Where is the Themes folder?</summary>
<br>

| System | Folder |
| --- | --- |
| macOS and Linux | `~/.config/spicetify/Themes` |
| Windows | `%appdata%\spicetify\Themes` |

</details>

## Choose your avatar

Click the star button at the bottom right of **Your Library**.

<img src="https://raw.githubusercontent.com/Masatoooo/spicetify-cosmic-violet/main/images/avatars.jpg" alt="The four choices: Luna, the moon cat, your own image, or no avatar" width="100%">

| Avatar | What it does |
| --- | --- |
| **Luna** | Watches your pointer, blinks, and nods while music plays. She dozes off when you pause and walk away. |
| **Moon cat** | Sways on its crescent moon and swings a little more while music plays. |
| **Your image** | Any PNG, JPG, WebP or GIF up to 12 MB. It tilts towards your pointer. |
| **No avatar** | Gives your library its full height back. |

Click the avatar for a surprise.

> [!TIP]
> A PNG with a transparent background looks best. For other pictures, turn on **Soften image edges** to blend the sides into the panel.

> [!NOTE]
> Your image is saved only on your computer. The theme never uploads it.

## Lyrics

The line being sung glows, the next one waits a little brighter, and the sky carries on behind them.

<img src="https://raw.githubusercontent.com/Masatoooo/spicetify-cosmic-violet/main/images/lyrics.jpg" alt="Synced lyrics on the night sky, with the current line glowing white" width="100%">

These are Spotify's own synced lyrics, so they light up line by line.

## Settings

Everything is in the same panel as the avatars, and it is remembered the next time you open Spotify.

| Setting | Choices |
| --- | --- |
| **Avatar** | Luna, Moon cat, Your image, No avatar |
| **Size** | Small, Medium, Large |
| **Soften image edges** | On or off, for your own image |
| **Moving sky and avatar** | On or off |

The panel is in English or Indonesian, depending on your language.

## Easy on your computer

- The sky is one still picture. Stars, comets and avatars slide over it as whole layers, so nothing is redrawn.
- Everything pauses while you scroll and while Spotify is hidden.
- It runs at half speed when another app is in front.
- There is no blur anywhere.
- If your system asks for reduced motion, the theme stays still.

## If something looks wrong

<details>
<summary>The avatar, stars or comets are missing</summary>
<br>

Theme scripts may be turned off. Run `spicetify config inject_theme_js 1`, then `spicetify apply`. The avatar also hides while Your Library is collapsed.

</details>

<details>
<summary>The lyrics page lost its style after a Spotify update</summary>
<br>

Spotify renames parts of its app in most updates, and the lyrics page depends on those names. This version was made for Spotify 1.3.14 and Spicetify 2.46.7. Please [open an issue](https://github.com/Masatoooo/spicetify-cosmic-violet/issues) with your Spotify version.

</details>

<details>
<summary>I want everything to stay still</summary>
<br>

Click the star button at the bottom right of Your Library and turn off **Moving sky and avatar**.

</details>

## License

[MIT](LICENSE). Luna, the moon cat and the sky were made for this theme.

Cosmic Violet is a community theme. It is not affiliated with Spotify or Spicetify.
