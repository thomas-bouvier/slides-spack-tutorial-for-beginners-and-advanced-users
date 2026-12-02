---
# You can also start simply with 'default'
theme: seriph
colorSchema: auto
# random image from a curated Unsplash collection by Anthony
# like them? see https://unsplash.com/collections/94734566/slidev
# background: https://cdn.jsdelivr.net/gh/slidevjs/slidev-covers@main/static/tZr3_JuURZA.webp
background: https://images.pexels.com/photos/11047223/pexels-photo-11047223.jpeg?cs=srgb&dl=pexels-vlad-samoylik-173187996-11047223.jpg&fm=jpg&w=1920&h=1282
# some information about your slides (markdown enabled)
title: Spack Tutorial for Beginners and Advanced Users
info: |
  ## Slidev Starter Template
  Presentation slides for developers.

  Learn more at [Sli.dev](https://sli.dev)
# apply unocss classes to the current slide
class: text-center
# https://sli.dev/features/drawing
drawings:
  persist: false
# slide transition: https://sli.dev/guide/animations.html#slide-transitions
transition: slide-left
# enable MDC Syntax: https://sli.dev/features/mdc
mdc: false
# open graph
# seoMeta:
#  ogImage: https://cover.sli.dev
fonts:
  mono: iosevka-normal Web
  local: iosevka-normal Web
favicon: https://numpex-pc5.gitlabpages.inria.fr/tutorials/images/favicon.png

hideInToc: true
---

<div class="flex flex-row items-center justify-center gap-12">
  <img src="./Logo_France_2030.svg" width=150 class="bg-white rounded-full">
  <div class="flex flex-col items-start">
    <h1 class="font-black text-left">Spack Tutorial for Beginners and Advanced Users</h1>
    <h3><a href="https://numpex.org/">NumPEx</a> <a href="https://numpex.org/exadi-development-and-integration/">Exa-DI WP3</a></h3>
    <h4>Thomas Bouvier</h4>
  </div>
</div>





---
src: ./slides/intro.md
---

---
hideInToc: true
layout: center
---

# Hands-on tutorial

- SSH into a computer center -- Grid'5000 in this tutorial, or CINES Adastra if you already have an account there.
- Install Spack, discover some of its commands.
- Install the Kokkos library.
- Install and run a Gysela mini-app relying on Kokkos and DDC, on the machine of your choice: `chiclet` (CPU), `chuc` (NVIDIA A100) or Adastra (AMD MI250X).
- Time for questions and discussion.



---

## The mental model

These are some of the key insights to understand how Spack works:

- 📦 Install Spack by cloning the [repo](https:://github.com/spack/spack). Multiple installations allowed.
- ✅ Activate Spack to run commands.
- 📌 Available package versions depend on your Spack clone.
- 🤝 Integrate system packages with "externals".
- 🌍 Write a list of "package specs" to be installed in your Spack environment.
- 🎛️ Package specs allow to pass options like <code class="color-blue">+cuda</code>.

---

## Running example: Kokkos → a Gysela app

<div class="grid grid-cols-2 gap-6">

<div>

**Grid'5000** ([connection guide](https://www.grid5000.fr/w/Getting_Started#Recommended_tips_and_tricks_for_an_efficient_use_of_Grid.275000))

```ssh-config
# ~/.ssh/config
Host g5k
  User login
  Hostname access.grid5000.fr
  ForwardAgent no
Host *.g5k
  User login
  ProxyCommand ssh g5k -W "$(basename %h .g5k):%p"
  ForwardAgent no
```

```bash
ssh lille.g5k
tmux
```

</div>

<div>

**Adastra** ([connection guide](https://dci.dci-gitlab.cines.fr/webextranet/quick_start/index.html))

```ssh-config
# ~/.ssh/config
Host adastra
  User login
  Hostname adastra.cines.fr
```

```bash
ssh adastra             # password auth (SSH keys refused)
myproject -l            # list your projects
myproject -a <project>  # select the project to charge
tmux
```

</div>

</div>



---

## Where to install our packages?

<div class="grid grid-cols-2 gap-6">

<div>

**Grid'5000**

Compilation can be resource-intensive, there are only 8 GB of RAM on the frontend nodes

<span v-mark.red="1">By default, you should compile on a compute node</span>

```bash
# Interactive shell on a CPU partition
oarsub --project lab-2026-numpex-spack-tutorial-v2 -t allowed=special \
  -I -p chiclet -l host=1/core=4,walltime=2:00:00

# Interactive shell on a A100 GPU partition
oarsub --project lab-2026-numpex-spack-tutorial-v2 -t allowed=special \
  -I -p chuc -l host=1/gpu=1,walltime=2:00:00
```

</div>

<div>

**Adastra**

Login nodes have plenty of RAM: <span v-mark.red="1">you can compile directly on the login node</span>

```bash
ssh user@adastra.cines.fr
# you're good
```

Beware of storage quotas: `$HOME` only holds 100 Gio / 300k files

- `$WORKDIR`: 15 Tio, not purged -- install packages there
- `$SCRATCHDIR`: 20 Tio, purged after 30 days

</div>

</div>



---

## Installing Spack core

To install Spack, make sure you have Python & Git. Then, we must clone the repo on the frontend/compute node (Grid'5000) or login node (Adastra):

```ansi
[0;90m# ==> Clone Spack[0m
 % git clone -b releases/v1.2 --single-branch --depth=100 https://github.com/spack/spack.git ~/spack

[0;90m# ==> Activate Spack[0m
 % . spack/share/spack/setup-env.sh

 % spack --version
1.2.2 (3e19345b6e12f5ff1b874f4059622fc6a1fd804a)
```

Spack core is installed in `~/spack`.

---

## Bootstrapping Spack 1/2

`spack config get` is useful to get a reconstruction of the current Spack config.

`spack config blame` is useful to understand the provenance of each config attribute.

You can also edit the config file manually as follows:

```bash
spack config --scope defaults:base edit config
```

On Grid'5000, the following command will set <span v-mark.red="1">where packages will be built</span>:

```bash
spack config --scope defaults:base add config:build_stage:/tmp/spack-stage
```




---

## Bootstrapping Spack 2/2

You may set the `install_tree` outside of `$HOME`, on a shared storage area.

On Grid'5000, the [Group Storage](https://www.grid5000.fr/w/Group_Storage) over NFS:

```bash
ln -s /srv/storage/my-group-storage@storage1.lyon.grid5000.fr/ /my-spack
spack config --scope defaults:base add config:install_tree:root:/my-spack/spack
```

On Adastra, the `work` storage area (15 Tio, never purged):

```bash
spack config --scope defaults:base add config:install_tree:root:$WORKDIR/spack
```





---

## Locking the concretizer arch

Locking Spack to the least common denominator of the machines to use:

```bash
spack config --scope defaults:base add packages:all:require:target=x86_64_v3
```

All the machines used in this tutorial support it: `chiclet` (AMD Zen), `chuc` (AMD Zen 3) and Adastra (AMD Zen 3/4). As does any Intel Haswell (2013) or AMD Zen (2017) and newer CPU.

This helps Spack to produce more portable binaries (not specific to a CPU micro-architecture).

Concretization results no longer depend on the machine you run Spack on: the target is always `x86_64_v3`.


```bash
spack config blame packages
```


---

## Compilers on Grid'5000

Make Spack aware of the system `gcc`:

> [!WARNING]
> Run this with **no module loaded** (check with `module list`).
> On Grid'5000, loading e.g. `gcc-toolchain` first would also register the Guix compiler, which can break builds in confusing ways.

```
 % spack compiler find
==> Added 1 new compiler to /home/tbouvier/.spack/packages.yaml
    gcc@14.2.0
```

```
 % spack compilers
==> Available compilers
-- gcc debian13-x86_64 ------------------------------------------
[e]  gcc@14.2.0
```

The [e] flag means the compiler was detected as external (does not come from the recipes repository)


---

## Compilers on Adastra


On Adastra, the default environment exposes the Cray compiler wrappers (`cc`/`CC`/`ftn`), which would break builds in confusing ways if registered.

Scan only the `gcc-toolset-13` collection instead:

```bash
spack compiler find /opt/rh/gcc-toolset-13/root/usr
```

```
 $ spack compiler find /opt/rh/gcc-toolset-13/root/usr
==> Added 1 new compiler to /lus/home/CT6/cad15174/tbouvier/.spack/packages.yaml
    gcc@13.3.1
```

```
  spack compilers
==> Available compilers
-- gcc rhel9-x86_64 ---------------------------------------------
[e]  gcc@13.3.1
```





---

## Modules on Adastra

Unlike Grid'5000, Adastra loads a Cray programming environment **by default** in every shell (`cpe`, `PrgEnv-cray`, `cray-mpich`, `cray-libsci`, ...) — check with `module list`.

Spack sanitizes the build environment (`CC`, `CFLAGS`, `LDFLAGS`, `LD_LIBRARY_PATH`, ...), but it **never purges the loaded modules**: they leak into the build of every package.

> [!WARNING]
> Run `module purge` before using Spack on Adastra.

---

Spack's can reuse external dependencies from the system, while Guix (and Nix) is completely isolated down to `glibc`.

For this reason, Spack does not fully achieve reproducibility, but it helps improve it.

<div class="flex justify-center">
  <img src="./guix-v-spack.svg" class="h-65 rounded-xl">
</div>

With Spack, `gcc` is typically brought by an external system package.





---

## Package recipes repository

Spack recipes are separate from Spack core.

```bash
spack config blame repos
```

The default config is as follows:

```yaml
---                                            repos:
~/spack/etc/spack/defaults/base/repos.yaml:14    builtin:
~/spack/etc/spack/defaults/base/repos.yaml:15      git: https://github.com/spack/spack-packages.git
~/spack/etc/spack/defaults/base/repos.yaml:16      branch: releases/v2026.06
```

When executing the first command that needs recipes (`spack list`, `spack install`, ...), Spack clones that repository into `~/.spack/package_repos/<url-hash>/`


```bash
spack cd --repo builtin
```


---

## Updating the package recipes repository

The recipes branch pinned by default (`releases/v2026.06` for Spack 1.2.2) may miss some recent NumPEx-related packages not yet released upstream

Let's pin the NumPEx fork of `spack-packages` at tag `v2026.10.2` instead:

```bash
spack config --scope defaults:base add 'repos:builtin:git:"https://github.com/numpex/spack-packages.git"'
spack config --scope defaults:base add repos:builtin:tag:v2026.10.2
spack config --scope defaults:base remove repos:builtin:branch
```

<span class="text-xs opacity-60">Available tags: <code>git ls-remote --tags https://github.com/numpex/spack-packages.git</code></span>

<v-click>

`spack repo update` clones the recipes repository at the configured tag (or updates an existing clone):

```ansi
 % spack repo update
==> builtin: Updated successfully.
```

</v-click>


---

## Finding a package

Web interface: https://packages.spack.io

```ansi
 % spack list kokkos
hpx-kokkos  kokkos  kokkos-fft  kokkos-kernels  kokkos-nvcc-wrapper  kokkos-tools  py-pennylane-lightning-kokkos  py-pykokkos-base
==> 8 packages

 % spack info kokkos
[1;34mCMakePackage:   [0mkokkos

[1;34mDescription:[0m
    Kokkos implements a programming model in C++ for writing performance
    portable applications targeting all major HPC platforms.

[1;34mHomepage: [0mhttps://github.com/kokkos/kokkos
```

You can also use `spack list 'py-*'`.

---


## Package specs

```ansi{1,2,6}
 % spack spec kokkos                                                                                  
 -   kokkos@5.1.1~aggressive_vectorization~cmake_lang+complex_align~cuda~debug~debug_bounds_check+deprecated_code~hip_relocatable_device_code~hpx~hwloc~ipo~openmp~pic~rocm+serial+shared~sycl~tests~threads~tuning~wrapper build_system=cmake build_type=Release cxxstd=20 generator=make intel_gpu_arch=none platform=linux os=debian13 target=x86_64_v3 %cxx=gcc@14.2.0
 -       ^cmake@3.31.11~doc+ncurses+ownlibs~qtgui build_system=generic build_type=Release platform=linux os=debian13 target=x86_64_v3 %c,cxx=gcc@14.2.0
 -           ^curl@8.20.0~gssapi~ldap~libidn2~librtmp~libssh~libssh2+nghttp2 build_system=autotools libs:=shared,static tls:=openssl platform=linux os=debian13 target=x86_64_v3 %c,cxx=gcc@14.2.0
...
[e]      ^gcc@14.2.0+binutils+bootstrap~graphite+libsanitizer~mold~nvptx~piclibs~profiled~strip build_system=autotools build_type=RelWithDebInfo languages:='c,c++,fortran' platform=linux os=debian13 target=x86_64 
 -       ^gcc-runtime@14.2.0 build_system=generic platform=linux os=debian13 target=x86_64_v3 
[e]      ^glibc@2.41 build_system=autotools platform=linux os=debian13 target=x86_64 
 -       ^gmake@4.4.1~guile build_system=generic platform=linux os=debian13 target=x86_64_v3 %c=gcc@14.2.0

```

Instead of package names, Spack uses **package specs**: a concrete spec is like a name, but it has a version, compiler, architecture, and build options associated with it.

<code>
kokkos <span class="color-cyan">@5.1.1</span> <span class="color-blue">~aggressive_vectorization ~cmake_lang</span> ...
</code>

Going from a package name to such a concrete spec is called **concretizing**.

---

[Spec documentation](https://spack.readthedocs.io/en/latest/package_fundamentals.html#specs-dependencies)

<code>
kokkos <span class="color-cyan">@5.1.1</span> <span class="color-blue">~aggressive_vectorization</span> <span class="color-pink">target=x86_64_v3 %cxx=gcc@14.2.0</span>
</code>

<v-click>

- <code class="color-cyan">@5.1.1</code>: [Version specifier](https://spack.readthedocs.io/en/latest/basic_usage.html#version-specifier).
  - Spack concretizes packages to a fixed version <code class="color-cyan">@X.Y.Z</code>.
  - As a user, you can specify a version range, e.g:
    - <code class="color-cyan">@4.7:</code>: Take <code class="color-cyan">@4.7.0</code>, <code class="color-cyan">@4.7.1</code>, etc. / <code class="color-cyan">@:5</code>: Up to v5 included <code class="color-cyan">@5.0.0</code>, <code class="color-cyan">@5.1.0</code>, etc.

</v-click>

<v-click>

- <code class="color-blue">~aggressive_vectorization</code>: Variant specifier.
  - <code class="color-blue">+</code> means the feature is enabled / <code class="color-blue">~</code> means the feature is disabled.
  - Variants can also be <code class="color-blue">name=value</code> pairs.

</v-click>

<v-click>

- <code class="color-pink">target=x86_64_v3</code>: Target specifier (locked earlier: "Locking the concretizer arch").
  - Similar to variants, but present in all packages.

</v-click>

<v-click>

- <code class="color-pink">%cxx=gcc@14.2.0</code>: Dependencies on compilers are also modeled by specs.

</v-click>


---

## Spack's Concretizer (= a Dependency Solver)

Given a set of requirements, in this case <span v-mark.red="0">two root specs</span>:

- Package <code>A<span class="color-cyan">@1.0:</span><span class="color-blue">+mpi</span></code>
- Package <code>B<span class="color-blue">+cuda</span></code> which requires <code>A<span class="color-cyan">@1.2:</span><span class="color-blue">+cuda</span></code>

**... Concretization**

Result is what you see from `spack spec`, the actual dependency tree of concrete specs.

<code>A<span class="color-cyan">@1.2:</span><span class="color-blue">+mpi+cuda</span></code> will be installed.

For a given set of specs, the concretizer solves all constraints (SAT problem) to generate a DAG of concrete dependencies.




---

## Package installation

We are ready to install Kokkos and some other packages:

```bash
spack install kokkos
```

```
Progress: 10/19  +/-: 4 jobs  /: filter  v: logs  n/p: next/prev
```

Once installed, you can make the package available with:

```bash
spack load kokkos
```

<v-click>

...but let's use <span v-mark.red="1">environments</span> instead!


- 📦 Multiple root specs -- run a single install command for all the packages you need
- 👥 Shareable / versionable -- share the environment file `spack.yaml` with your colleagues
- 🔒 Isolated -- environments won't conflict between each other

</v-click>


---

## Using a binary cache (= buildcache / mirror)

Compilation can take quite some time depending on your hardware: adding a binary cache may dramatically speed up the process.

```bash
spack mirror add spack-stack oci://ghcr.io/numpex/spack-stack --type binary --unsigned
```

```yaml
# ~/.spack/mirrors.yaml
mirrors:
  spack-stack:
    url: oci://ghcr.io/numpex/spack-stack
    binary: true # [!code highlight]
    source: false # [!code highlight]
    signed: false # [!code highlight]
```

Adding a binary cache influences the concretizer, which will try to reuse binaries compatible with your specs.

[Official documentation](https://spack.readthedocs.io/en/latest/binary_caches.html) on binary caches.




---
class: capped-code
---

<!-- TODO: re-capture this output on a chiclet compute node with the current env (reconstructed here: debian13 host, ubuntu24.04 buildcache, target locked to x86_64_v3) -->

```ansi {1,3,6,8}
tbouvier@chiclet-1  % spack spec cmake
[92m[+][0m  cmake[0;36m@3.30.9[0m[0;94m~doc+ncurses+ownlibs~qtgui build_system=generic build_type=Release patches=dbc3892,fdea723[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m %c,cxx=gcc@14.2.0[0m
[96m[b][0m      ^compiler-wrapper[0;36m@1.0[0m[0;94m build_system=generic[0m[0;35m platform=linux[0m[0;35m os=ubuntu24.04[0m[0;35m target=x86_64_v3[0m[0;32m [0m
[92m[+][0m      ^curl[0;36m@8.20.0[0m[0;94m~gssapi~ldap~libidn2~librtmp~libssh~libssh2+nghttp2 build_system=autotools libs:=shared,static tls:=openssl[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m %c,cxx=gcc@14.2.0[0m
[92m[+][0m          ^nghttp2[0;36m@1.67.1[0m[0;94m build_system=autotools[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m %c,cxx=gcc@14.2.0[0m
[96m[b][0m              ^diffutils[0;36m@3.12[0m[0;94m build_system=autotools[0m[0;35m platform=linux[0m[0;35m os=ubuntu24.04[0m[0;35m target=x86_64_v3[0m[0;32m %c=gcc@14.2.0[0m
[92m[+][0m          ^openssl[0;36m@3.6.1[0m[0;94m~docs+shared build_system=generic certs=mozilla[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m %c,cxx=gcc@14.2.0[0m
[96m[b][0m              ^ca-certificates-mozilla[0;36m@2026-03-19[0m[0;94m build_system=generic[0m[0;35m platform=linux[0m[0;35m os=ubuntu24.04[0m[0;35m target=x86_64_v3[0m[0;32m [0m
[95m[e][0m      ^gcc[0;36m@14.2.0[0m[0;94m+binutils+bootstrap~graphite+libsanitizer~mold~nvptx~piclibs~profiled~strip build_system=autotools build_type=RelWithDebInfo languages:='c,c++,fortran'[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64[0m[0;32m [0m
[92m[+][0m      ^gcc-runtime[0;36m@14.2.0[0m[0;94m build_system=generic[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m [0m
[95m[e][0m      ^glibc[0;36m@2.41[0m[0;94m build_system=autotools[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64[0m[0;32m [0m
[92m[+][0m      ^gmake[0;36m@4.4.1[0m[0;94m~guile build_system=generic[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m %c=gcc@14.2.0[0m
[92m[+][0m      ^ncurses[0;36m@6.6[0m[0;94m~symlinks+termlib abi=none build_system=autotools patches=7a351bc[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m %c,cxx=gcc@14.2.0[0m
[92m[+][0m      ^zlib-ng[0;36m@2.3.3[0m[0;94m+compat+new_strategies+opt+pic+shared build_system=autotools[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m %c,cxx=gcc@14.2.0[0m
[96m[b][0m  kokkos[0;36m@5.1.1[0m[0;94m~aggressive_vectorization~cmake_lang+complex_align~cuda~debug~debug_bounds_check+deprecated_code~hip_relocatable_device_code~hpx~hwloc~ipo~openmp+pic~rocm+serial+shared~sycl~tests~threads~tuning~wrapper build_system=cmake build_type=Release cxxstd=20 generator=make intel_gpu_arch=none[0m[0;35m platform=linux[0m[0;35m os=ubuntu24.04[0m[0;35m target=x86_64_v3[0m[0;32m %cxx=gcc@14.2.0[0m
[96m[b][0m  kokkos-fft[0;36m@1.1.0[0m[0;94m~ipo build_system=cmake build_type=Release device_backend=none generator=make host_backend:=fftw-serial[0m[0;35m platform=linux[0m[0;35m os=ubuntu24.04[0m[0;35m target=x86_64_v3[0m[0;32m %cxx=gcc@14.2.0[0m
[96m[b][0m  kokkos-kernels[0;36m@5.1.1[0m[0;94m~blas~cblas~cublas~cuda~cusolver~cusparse~execspace_cuda~execspace_openmp~execspace_serial~execspace_threads~ipo~lapack~lapacke~memspace_cudaspace~memspace_cudauvmspace~mkl~openmp~rocblas~rocsolver~rocsparse~serial+shared~superlu~threads build_system=cmake build_type=Release generator=make layouts=left offsets:=int,size_t ordinals:=int scalars:=double[0m[0;35m platform=linux[0m[0;35m os=ubuntu24.04[0m[0;35m target=x86_64_v3[0m[0;32m %cxx=gcc@14.2.0[0m
```

<br/>

- <code class="text-pink">os=ubuntu24.04 %gcc@14.2.0</code>: The concretizer adopted the OS and compiler of the cached binaries from the NumPEx buildcache, even when your machine runs a different OS.
- <code class="text-pink">target=x86_64_v3</code>: The micro-architecture is the one we locked earlier.
- <code class="text-pink">[+]</code> installed · <code class="text-pink">[b]</code> available in the binary cache · <code class="text-pink">[e]</code> external package



---

## Spack environments

From the [official documentation](https://spack.readthedocs.io/en/latest/environments.html):

<blockquote>

An environment is used to group a set of specs intended for some purpose to be built, rebuilt, and deployed in a coherent fashion. Environments define aspects of the installation of the software, such as:
  - which specs to install;
  - how those specs are configured; and
  - where the concretized software will be installed.

</blockquote>

```bash
spack env create gysela-io
```
```console
==> Created environment gysela-io in: /home/tbouvier/spack/var/spack/environments/gysela-io
==> Activate with: spack env activate gysela-io
```
```bash
spack env activate gysela-io
```

`spack env status` is useful to check which environment in currently activated.

`despacktivate` unloads the current env.

---
hideInToc: true
---

`spack config edit` allows to open the environment file `spack.yaml`.

```yaml
# ~/spack/var/spack/environments/gysela-io/spack.yaml
spack:
  specs:  # These are root specs
  - A
  - B
  view: true
  concretizer:
    unify: true
```

- <span v-mark.red="-1"><code>specs</code>: List of packages to install.</span>

Less importantly:
- `view`: Use a filesystem view of the `install_tree` directory.
- `concretizer:unify`: All packages are reused across root specs' dependencies.

---

To add packages to the (currently activated) environment, we have 2 options:

- Manually edit the `spack.yaml` file using `spack config edit` (or vim).
- Call `spack add <spec>`, which will edit environment for us.

```bash
spack add kokkos
```
```console
==> Adding kokkos to environment gysela-io
```

<br/>

```yaml
spack:
  specs:
  - kokkos
  view: true
  concretizer:
    unify: true
```

---

We could build a CUDA-enabled `kokkos` instead:

```bash
spack add kokkos +cuda cuda_arch=80
```

<!-- TODO: re-capture on chuc -- cuda@13.1.2 is in the buildcache (debian13, x86_64_v3): with "require: cuda@13" it may be reused instead of built locally -->

```ansi
 -   xg7ab5t  kokkos@5.1.1~aggressive_vectorization~alloc_async~cmake_lang+complex_align+cuda~cuda_constexpr~cuda_relocatable_device_code~debug~debug_bounds_check+deprecated_code~hip_relocatable_device_code~hpx~h
wloc~ipo~openmp~pic~rocm+serial+shared~sycl~tests~threads~tuning+wrapper build_system=cmake build_type=Release cuda_arch=80 cxxstd=20 generator=make intel_gpu_arch=none platform=linux os=debian13 target=x86_64_v3 %cxx=
gcc@14.2.0
...
[+]  xprgddv      ^compiler-wrapper@1.1.0 build_system=generic platform=linux os=debian13 target=x86_64_v3 
[+]  n5po5c7      ^cuda@13.3.0~allow-unsupported-compilers~dev build_system=generic platform=linux os=debian13 target=x86_64_v3 
[+]  226gm7f          ^coreutils@9.10~gprefix build_system=autotools platform=linux os=debian13 target=x86_64_v3 %c=gcc@14.2.0
....
[e]  vwqmlke      ^gcc@14.2.0+binutils+bootstrap~graphite+libsanitizer~mold~nvptx~piclibs~profiled~strip build_system=autotools build_type=RelWithDebInfo languages:='c,c++,fortran' platform=linux os=debian13 targ
et=x86_64 
[+]  7t2tqv3      ^gcc-runtime@14.2.0 build_system=generic platform=linux os=debian13 target=x86_64_v3 
[e]  dln4y65      ^glibc@2.41 build_system=autotools platform=linux os=debian13 target=x86_64
```

Nodes `chuc-[1-8]` are equipped with 4 x NVIDIA A100 GPUs (compute capability 8.0).



---

## Get a complete environment for the Gysela IO mini-app

Say I am developing a C++ app in the Gysela framework demonstrating I/O operations.

```bash
git clone --recursive https://github.com/thomas-bouvier/gysela-io ~/git-gysela-io
```

**... the package for my app is not in Spack yet**

- We have to declare all dependencies appearing in our app in a `spack.yaml` file.

<v-click>

- This work has been done in the repository you just cloned.

```bash
rm ~/spack/var/spack/environments/gysela-io/spack.yaml
cp ~/git-gysela-io/spack.yaml ~/spack/var/spack/environments/gysela-io/
```

On Adastra, use the environment file adapted to the machine instead: it reuses the system Cray MPICH and the ROCm stack through externals, so they are not rebuilt from source:

```bash
cp ~/git-gysela-io/spack-adastra.yaml ~/spack/var/spack/environments/gysela-io/spack.yaml
```

</v-click>


---
class: small-code
---

## Choose your machine: chiclet, chuc or Adastra

The environment file we just copied installs a **CPU-only** stack. Now is the time to choose where you will run the app to edit the specs accordingly, **before concretizing**.

- **chiclet** (CPU): keep the specs as they are.
- **chuc** (4 x NVIDIA A100, compute capability 8.0):

```yaml
spack:
  specs:
  - kokkos@5.1 +serial # [!code --]
  - kokkos@5.1 +serial +cuda cuda_arch=80 # [!code ++]
  packages:
    cuda:  # [!code ++]
      require: cuda@13  # [!code ++]
```


- **Adastra** (AMD MI250X): swap the serial-only variant for the ROCm one:

```yaml
  - kokkos@5.1 +serial # [!code --]
  - kokkos@5.1 +serial +rocm amdgpu_target=gfx90a # [!code ++]
```

`gfx90a` matches the MI250X. MPI needs no change: Cray MPICH is already configured in `spack-adastra.yaml`.



---
src: ./slides/externals.md
---



---

## Environment concretization

<br/>

<div class="w-full flex flex-row justify-center">

```mermaid {scale: 1.0}
flowchart LR
  A[spack.yaml] --> B[spack concretize] --> C[spack install]
```

</div>

Concretization reads specs from `spack.yaml` to calculate the DAG of concrete dependencies.

This will generate a `spack.lock` locking every version of every package in place.

```ansi
 % spack concretize

 % spack cd -e gysela-io

[0;90m# To force concretization and overwrite the spack.lock file[0m
 % spack concretize --force
```

You may commit the `spack.lock` alongside `spack.yaml` to improve reproducibility.


---

If you skip the concretization step `spack concretize`, `spack install` will concretize for each run (which takes time), and won't save it to the `spack.lock`.



```json
// spack.lock
{
  "_meta": {
    "file-type": "spack-lockfile",
    "lockfile-version": 6
  },
  "roots": [
    {
      "hash": "ylsnhrukizj6kfprn5rbawyaophnkwgw",
      "spec": "kokkos"
// ...
```


---

## Environment concretization when using a binary cache 1/2

By default, the concretizer tries to reuse cached binaries compatible with your specs -- even adopting the OS and the compiler of the buildcache, as seen earlier with `spack spec`.

The NumPEx buildcache aggregates binaries built on many machines (`spack buildcache list`):

```console
-- linux-almalinux9-sapphirerapids / %c,cxx=gcc@14.3.0 ----------
-- linux-debian11-x86_64 / %c,cxx=gcc@13.2.0 --------------------
-- linux-rocky9-zen3 / %c,cxx=gcc@11.5.0 ------------------------
-- linux-ubuntu22.04-x86_64_v3 / %c,cxx=gcc@14.2.0 --------------
-- linux-ubuntu24.04-x86_64_v3 / %c,cxx=gcc@14.2.0 --------------
-- linux-debian13-x86_64_v3 / %cxx=gcc@14.2.0 -------------------
...
```

- Our `target=x86_64_v3` lock filters this cache: the `almalinux9` / `debian11` entries are never reused.
- The compatible entries still span several OSes -- one solve can mix them (next slide).

---
class: capped-code
---

## Environment concretization when using a binary cache 2/2

The default solve of our environment, recalled from earlier:

<!-- TODO: same output as the teaser slide after "Using a binary cache" -- update both on re-capture -->

```ansi {1,2}
tbouvier@chiclet-1  % spack spec
[92m[+][0m  cmake[0;36m@3.30.9[0m[0;94m~doc+ncurses+ownlibs~qtgui build_system=generic build_type=Release patches=dbc3892,fdea723[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m %c,cxx=gcc@14.2.0[0m
[96m[b][0m      ^compiler-wrapper[0;36m@1.0[0m[0;94m build_system=generic[0m[0;35m platform=linux[0m[0;35m os=ubuntu24.04[0m[0;35m target=x86_64_v3[0m[0;32m [0m
[92m[+][0m      ^curl[0;36m@8.20.0[0m[0;94m~gssapi~ldap~libidn2~librtmp~libssh~libssh2+nghttp2 build_system=autotools libs:=shared,static tls:=openssl[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m %c,cxx=gcc@14.2.0[0m
[92m[+][0m          ^nghttp2[0;36m@1.67.1[0m[0;94m build_system=autotools[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m %c,cxx=gcc@14.2.0[0m
[96m[b][0m              ^diffutils[0;36m@3.12[0m[0;94m build_system=autotools[0m[0;35m platform=linux[0m[0;35m os=ubuntu24.04[0m[0;35m target=x86_64_v3[0m[0;32m %c=gcc@14.2.0[0m
[92m[+][0m          ^openssl[0;36m@3.6.1[0m[0;94m~docs+shared build_system=generic certs=mozilla[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m %c,cxx=gcc@14.2.0[0m
[96m[b][0m              ^ca-certificates-mozilla[0;36m@2026-03-19[0m[0;94m build_system=generic[0m[0;35m platform=linux[0m[0;35m os=ubuntu24.04[0m[0;35m target=x86_64_v3[0m[0;32m [0m
[95m[e][0m      ^gcc[0;36m@14.2.0[0m[0;94m+binutils+bootstrap~graphite+libsanitizer~mold~nvptx~piclibs~profiled~strip build_system=autotools build_type=RelWithDebInfo languages:='c,c++,fortran'[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64[0m[0;32m [0m
[92m[+][0m      ^gcc-runtime[0;36m@14.2.0[0m[0;94m build_system=generic[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m [0m
[95m[e][0m      ^glibc[0;36m@2.41[0m[0;94m build_system=autotools[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64[0m[0;32m [0m
[92m[+][0m      ^gmake[0;36m@4.4.1[0m[0;94m~guile build_system=generic[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m %c=gcc@14.2.0[0m
[92m[+][0m      ^ncurses[0;36m@6.6[0m[0;94m~symlinks+termlib abi=none build_system=autotools patches=7a351bc[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m %c,cxx=gcc@14.2.0[0m
[92m[+][0m      ^zlib-ng[0;36m@2.3.3[0m[0;94m+compat+new_strategies+opt+pic+shared build_system=autotools[0m[0;35m platform=linux[0m[0;35m os=debian13[0m[0;35m target=x86_64_v3[0m[0;32m %c,cxx=gcc@14.2.0[0m
[96m[b][0m  kokkos[0;36m@5.1.1[0m[0;94m~aggressive_vectorization~cmake_lang+complex_align~cuda~debug~debug_bounds_check+deprecated_code~hip_relocatable_device_code~hpx~hwloc~ipo~openmp+pic~rocm+serial+shared~sycl~tests~threads~tuning~wrapper build_system=cmake build_type=Release cxxstd=20 generator=make intel_gpu_arch=none[0m[0;35m platform=linux[0m[0;35m os=ubuntu24.04[0m[0;35m target=x86_64_v3[0m[0;32m %cxx=gcc@14.2.0[0m
[96m[b][0m  kokkos-fft[0;36m@1.1.0[0m[0;94m~ipo build_system=cmake build_type=Release device_backend=none generator=make host_backend:=fftw-serial[0m[0;35m platform=linux[0m[0;35m os=ubuntu24.04[0m[0;35m target=x86_64_v3[0m[0;32m %cxx=gcc@14.2.0[0m
[96m[b][0m  kokkos-kernels[0;36m@5.1.1[0m[0;94m~blas~cblas~cublas~cuda~cusolver~cusparse~execspace_cuda~execspace_openmp~execspace_serial~execspace_threads~ipo~lapack~lapacke~memspace_cudaspace~memspace_cudauvmspace~mkl~openmp~rocblas~rocsolver~rocsparse~serial+shared~superlu~threads build_system=cmake build_type=Release generator=make layouts=left offsets:=int,size_t ordinals:=int scalars:=double[0m[0;35m platform=linux[0m[0;35m os=ubuntu24.04[0m[0;35m target=x86_64_v3[0m[0;32m %cxx=gcc@14.2.0[0m
```

<v-click>

To concretize **without** the buildcache influencing the solve, pass `--fresh` when installing:

```ansi
 % spack install [--fresh]

[0;90m# To redo the solve of an already concretized environment[0m
 % spack concretize --fresh --force
```

- The concretizer then ignores installed packages and cached binaries, solving for the **newest** configuration -- not the one dictated by the cache.
- Cached binaries are still used when they *happen to match* the fresh solve.
- Middle ground: `--fresh-roots` solves the root specs fresh while still reusing dependencies.

</v-click>


---

After installing packages, we can use the `spack find [spec]` command to query which packages are installed.

```
 % spack find                 
==> In environment gysela-io (30 root specs)
[+] cmake@3.30
[+] ddc@0.15+fft+pdi+splines
[+] ginkgo@1.11
[+] gmgpolar@2.3
[+] googletest@1.14+gmock
[+] koliop@0.2
[+] kokkos@5.1+serial
[+] kokkos-fft@1.1 host_backend=fftw-serial
...
```

The `spack find` command can also take a `-d` flag, which can show dependency information.

We can also use the `spack graph [spec]` command to view the entire DAG as a graph.





---
class: small-code
---

## Building our Gysela app using a CMake workflow 1/2

Now that the env is ready, we build our application as usual:

```bash
cd ~/git-gysela-io
rm -rf build
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build -j 4 -t gys_checkpointing
```


The `rm -rf build` ensures CMake does not reuse a cached configuration from a previous attempt.

> **Rule of thumb:** redo this build whenever the env's **C++ dependencies** may have changed — edited specs, `spack concretize --force`, `spack repo update` — or when in doubt. The app binary is tied to the exact library builds it was linked against.

On Adastra, compile with `hipcc` (required by the ROCm backend of Kokkos) and link the GPU-aware MPI transport layer of Cray MPICH:

```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release \
      -DCMAKE_CXX_COMPILER=hipcc \
      -DCMAKE_EXE_LINKER_FLAGS="-L/opt/cray/pe/mpich/8.1.30/gtl/lib -lmpi_gtl_hsa"
```




---

## Building our Gysela app using a CMake workflow 2/2



The usual `find_packages()` will resolve to the environment's dependencies:

```cmake
# gysela-io/CMakeLists.txt
cmake_minimum_required(VERSION 3.25)
project(gysela-mini-app_io CXX)

find_package(DDC REQUIRED COMPONENTS pdi)
find_package(MPI REQUIRED COMPONENTS CXX)
find_package(paraconf REQUIRED COMPONENTS C)
find_package(PDI REQUIRED COMPONENTS C)
add_subdirectory(gyselalibxx)
```




---

## Running our Gysela app on Grid'5000

Time to launch our application:

```bash
cd ~/git-gysela-io
./simulations/checkpointing/deisa-dask_launch_script.sh 1 1
```

<div class="w-full flex flex-row justify-center">

```mermaid {scale: 0.7}
graph LR
    A["Dask Scheduler"] --> B["Dask Workers"]
    B --> C["Analytics - python3"]
    B --> D["Simulation - mpirun"]
    C --> E["Wait and Cleanup"]
    D --> E
    
    style A fill:#e1f5ff
    style B fill:#e1f5ff
    style C fill:#ffe1e1
    style D fill:#ffe1e1
    style E fill:#f0f0f0
```

</div>

> The simulation generates 5D particle distribution functions (gyrokinetic plasma physics). Analytics computes fluid moments (density, velocity, temperature) in-situ via Dask + Deisa.



---

## Running our Gysela app on Adastra

On Adastra, `mpirun` is not allowed: MPI programs must go through SLURM's `srun`.

Submit the SLURM variant of the launch script as a batch job, from the root of the repository: the resource requests are in its `#SBATCH` header, where `<project>` is the DARI project to charge (see `myproject -l`):

```bash
sbatch simulations/checkpointing/slurm_deisa-dask_launch_script.sh 1 1
```

The job output lands in `slurm-<jobid>.out` (watch it with `tail -f`).

- `<nsimu_procs>`: number of MPI ranks for the simulation
- `<nworker_proc>`: number of Dask workers for the analytics

> [!WARNING]
> Do not run the script from `srun --pty bash`: that step holds the GPU of the allocation, and the simulation step (`srun --gpus-per-task=1`) never starts.



---
class: small-code
---

## Quick look at the Gysela output 1/2

At every iteration, the analytics writes the computed fluid moments (`density`, `velocity`, `temperature`) to HDF5 files.

```
 % ls output/
normal_fluid_moments_0.h5 ... normal_fluid_moments_9.h5
```

`python`, `h5py` and `matplotlib` are available inside our Spack environment

Let's plot the density at each iteration:

```python
import os, h5py, matplotlib.pyplot as plt
os.makedirs("density_output", exist_ok=True)
for t in range(10):
    with h5py.File(f"output/normal_fluid_moments_{t}.h5") as f:
        plt.figure()
        plt.imshow(f["density"][0, 0], cmap="hot")  # species 0, first radial slice
        plt.colorbar()
        plt.savefig(f"density_output/density_iter_{t}.jpg")
```

Swap `density` for `velocity` or `temperature` to plot the other moments.

---

## Quick look at the Gysela output 2/2

You can retrieve the generated images on your laptop:

```bash
rsync -r lille.g5k:git-gysela-io/density_output/ .    # Grid'5000
rsync -r adastra:git-gysela-io/density_output/ .     # Adastra
```

The density at each iteration:

<div class="grid grid-cols-5 gap-2">
  <img src="./gysela_output/density/iter_0.jpg" class="w-full h-24 object-cover rounded" />
  <img src="./gysela_output/density/iter_1.jpg" class="w-full h-24 object-cover rounded" />
  <img src="./gysela_output/density/iter_2.jpg" class="w-full h-24 object-cover rounded" />
  <img src="./gysela_output/density/iter_3.jpg" class="w-full h-24 object-cover rounded" />
  <img src="./gysela_output/density/iter_4.jpg" class="w-full h-24 object-cover rounded" />
  <img src="./gysela_output/density/iter_5.jpg" class="w-full h-24 object-cover rounded" />
  <img src="./gysela_output/density/iter_6.jpg" class="w-full h-24 object-cover rounded" />
  <img src="./gysela_output/density/iter_7.jpg" class="w-full h-24 object-cover rounded" />
  <img src="./gysela_output/density/iter_8.jpg" class="w-full h-24 object-cover rounded" />
  <img src="./gysela_output/density/iter_9.jpg" class="w-full h-24 object-cover rounded" />
</div>




---

## Packaging our Gysela app

There is no package `py-gysela-mini-app-io` in Spack.

Writing a Spack recipe for our Gysela mini-app would allow:

<v-click>

- To move the flattened packages present in our `spack.yaml` env to the recipe `py_gysela_mini_app_io/package.py` ;

  - `spack install py-gysela-mini-app-io` would work out of the box (instead of `spack install -e gysela-io` in a git-cloned environment)

</v-click>


<v-click>

- To use the `spack develop` command to avoid using `cmake` commands entirely.

  - `spack develop py-gysela-mini-app-io` would allow to develop a local copy of the package.

</v-click>


<v-click>

Packaging `py-gysela-mini-app-io` would bring clarity for both users and developers of our app.

</v-click>




---

## Developing a package with `spack develop` 1/2

`py-gysela-mini-app-io` is not packaged in Spack: let's `spack develop py-deisa-dask@0.6.2` instead, one of the root specs of the env

The `spack develop` command marks the given spec as a <em>develop</em> package:

```bash
spack develop py-deisa-dask@0.6.2
```

```yaml
# spack.yaml
spack:
  specs:
  - ...
  - py-deisa-dask
  develop:
    py-deisa-dask:
      spec: py-deisa-dask@=0.6.2
```

An existing path can be provided with `spack develop --path <path> <spec>`.

---

## Developing a package with `spack develop` 2/2

Looking at the concretized specs using `spack spec`, you will see a "reserved" variant <span class="color-blue">dev_path=</span>.

```
 -   py-deisa-dask@0.6.2~mpi build_system=python_pip dev_path=/home/tbouvier/spack/var/spack/environments/gysela-io/py-deisa-dask platform=linux os=debian13 target=x86_64_v3
[+]      ^py-deisa-core@0.6.0 build_system=python_pip platform=linux os=debian13 target=x86_64_v3
```

Let's modify a source file (adding a simple `print()` statement):

```bash
spack cd -c py-deisa-dask
vim src/deisa/dask/deisa.py
```

Now, `spack install` will automatically do an overwrite install if any of the local source files changes.


---

## Binary cache with `spack develop` 1/2

Specs marked as 'develop' (those with a `dev_path=`) must not be pushed to, nor fetched from, a binary cache: their sources are local and change frequently.

Buildcaches support `include_binary` / `exclude_binary`: lists of spec patterns applied on both push and pull ([more documentation](https://spack.readthedocs.io/en/latest/binary_caches.html#including-and-excluding-specs-in-build-caches))


Edit the environment (`spack config edit`):

```yaml
  mirrors:
    spack-stack:
      url: oci://ghcr.io/numpex/spack-stack
      binary: true
      source: false
      signed: false
      exclude_binary: # [!code ++]
      - "dev_path=*" # [!code ++]
```

---

## Binary cache with `spack develop` 2/2

Patterns are regular spec expressions, for example:

- `"dev_path=*"`: specs under development
- `"%gcc"`: specs compiled with gcc
- `"^mpich"`: specs depending on mpich

If a spec matches both filters, exclusion wins.

Ok, we can just `spack install` to build the local copy of `py-deisa-dask`:

```bash
spack install  # This will build the local copy
```

> `spack install` rebuilds **only the developed package** from the local sources — the rest of the DAG stays as locked. Our C++ app is not a Spack package: it keeps using the CMake workflow, and a Python-only change does not require redoing the `cmake` build.

---

## Recommended workflows

For local development:

- Start with a Spack environment `spack.yaml`.
- Add your project dependencies to it.
- Build your application as usual.
- CMake does not track Spack: after a linked dependency is reinstalled (edited specs, `spack develop`), redo the app build.

For more advanced users:

- Write a Spack recipe for your application / library.
- Use the `spack develop` to build it using Spack commands only.
- Spack then rebuilds your app — and any affected dependent — automatically on `spack install` when sources changed.


---
layout: center
---

# Advanced topics




---

## Writing a package recipe

- [Official documentation](https://spack-tutorial.readthedocs.io/en/latest/tutorial_packaging.html) on package recipes.
- `spack create -n my-package`: Generate a new package recipe.

```python
class MyPackage(CMakePackage):
  git = "file:///path/to/repo"  # or https://...

  version("main", branch="main")

  depends_on("mpi")
  depends_on("blas")
  depends_on("cuda")
```

```yaml
spack:
  specs:
  - my-package ^cuda@11 ^mpich@4 +fortran ^openblas
```




---

## Compilation errors

If you get a compilation error for a specific Spack package, [please open an issue](https://github.com/spack/spack-packages/issues) about it.

The maintainer of the [package recipe](https://github.com/spack/spack-packages/blob/develop/repos/spack_repo/builtin/packages/kokkos/package.py) will be notified about your issue.

<image class="flex flex-col items-center">
  <img width="500px" src="./issue.png" >
  <strong>Posting a GitHub issue</strong>
</image>

Once merged, the fix can be retrieved using `spack repo update`.



---
src: ./slides/sources.md
---
