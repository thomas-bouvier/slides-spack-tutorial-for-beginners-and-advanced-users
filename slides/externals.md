---
class: small-code
---

## Externals (Adastra)

* **External packages**: pre-installed software that Spack reuses instead of building it
* **Use cases**: system MPI, vendor-optimized libraries, licensed software
* In this tutorial, only **Adastra** uses them: `spack-adastra.yaml` reuses the system Cray MPICH/ROCm stack from `/opt` -- on Grid'5000, no externals are configured


```yaml
# Excerpt of spack-adastra.yaml (gysela-io repo)
packages:
  mpi:
    require: cray-mpich  # MPI resolves to the system Cray MPICH
  cray-mpich:
    buildable: false  # never build MPI ourselves
    externals:
    - spec: cray-mpich@8.1.30 +gtl +rocm amdgpu_target=gfx90a
      prefix: /opt/cray/pe/mpich/8.1.30/ofi/gnu/11.2
  ...
```


The external `spec` must describe the installation as it is: `cray-mpich@8.1.30 +gtl +rocm amdgpu_target=gfx90a`.

Externals can also be detected automatically with `spack external find`.
